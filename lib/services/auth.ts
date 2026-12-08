import { createHash, randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db/connect";
import { Session } from "@/lib/db/models/session";
import { User } from "@/lib/db/models/user";
import { toId } from "@/lib/db/serialize";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { verifyPassword } from "@/lib/auth/password";
import type { SessionUser } from "@/lib/types";

const INVALID = "Invalid email or password.";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toSessionUser(user: {
  _id: unknown;
  name: string;
  email: string;
  role: SessionUser["role"];
}): SessionUser {
  return {
    id: toId(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function authenticate(email: string, password: string): Promise<SessionUser> {
  await connectDB();
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !user.isActive) {
    throw new AppError("UNAUTHENTICATED", INVALID);
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new AppError("UNAUTHENTICATED", INVALID);
  }
  user.lastLoginAt = new Date();
  await user.save();
  return toSessionUser(user);
}

export async function createSessionRecord(
  userId: string,
  userAgent?: string,
): Promise<{ token: string; expiresAt: Date }> {
  await connectDB();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + getEnv().SESSION_TTL_DAYS);
  await Session.create({
    tokenHash: hashToken(token),
    userId,
    expiresAt,
    userAgent,
  });
  return { token, expiresAt };
}

export async function getUserBySessionToken(token: string): Promise<SessionUser | null> {
  await connectDB();
  // One round trip: session + its user via $lookup (was two sequential queries).
  const [row] = await Session.aggregate<{
    user?: Parameters<typeof toSessionUser>[0] & { isActive: boolean };
  }>([
    { $match: { tokenHash: hashToken(token), expiresAt: { $gt: new Date() } } },
    { $limit: 1 },
    {
      $lookup: {
        from: User.collection.name,
        localField: "userId",
        foreignField: "_id",
        as: "user",
      },
    },
    { $project: { user: { $first: "$user" } } },
  ]);
  const user = row?.user;
  if (!user || !user.isActive) {
    return null;
  }
  return toSessionUser(user);
}

export async function deleteSessionByToken(token: string): Promise<void> {
  await connectDB();
  await Session.deleteOne({ tokenHash: hashToken(token) });
}

export async function deleteSessionsForUser(userId: string): Promise<void> {
  await connectDB();
  await Session.deleteMany({ userId });
}
