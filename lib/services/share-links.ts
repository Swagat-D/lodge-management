import { createHash, randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db/connect";
import { ShareLink } from "@/lib/db/models/share-link";
import { User } from "@/lib/db/models/user";
import { toId, toIso } from "@/lib/db/serialize";
import type { CreatedShareLink, ShareLinkState, ShareLinkView } from "@/lib/dto/share";
import { AppError } from "@/lib/errors";
import { logAudit } from "@/lib/services/audit";
import type { Actor } from "@/lib/types";

const MINUTE_MS = 60_000;

export function hashShareToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function computeShareLinkState(
  link: { revokedAt?: Date | null; expiresAt?: Date | null },
  now: Date,
): ShareLinkState {
  if (link.revokedAt) return "revoked";
  if (link.expiresAt && link.expiresAt.getTime() <= now.getTime()) return "expired";
  return "active";
}

export async function createShareLink(
  input: { label: string; expiresInDays?: 1 | 7 | 30 | 90 | null },
  actor: Actor,
  now = new Date(),
): Promise<CreatedShareLink> {
  await connectDB();
  const token = generateToken();
  const tokenHash = hashShareToken(token);
  const expiresAt =
    input.expiresInDays == null
      ? undefined
      : new Date(now.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000);

  const doc = await ShareLink.create({
    tokenHash,
    token,
    label: input.label.trim(),
    createdBy: actor.id,
    expiresAt,
  });

  await logAudit({
    actorId: actor.id,
    action: "SHARE_CREATE",
    entity: "shareLink",
    entityId: toId(doc._id),
    summary: `Created share link "${doc.label}"`,
  });

  return {
    id: toId(doc._id),
    token,
    path: `/share/${token}`,
  };
}

export async function listShareLinks(now = new Date()): Promise<ShareLinkView[]> {
  await connectDB();
  const links = await ShareLink.find({}).sort({ createdAt: -1 }).lean().exec();
  const creatorIds = [...new Set(links.map((link) => toId(link.createdBy)))];
  const users = await User.find({ _id: { $in: creatorIds } })
    .select("name")
    .lean()
    .exec();
  const nameById = new Map(users.map((user) => [toId(user._id), user.name] as const));

  return links.map((link) => ({
    id: toId(link._id),
    label: link.label,
    createdByName: nameById.get(toId(link.createdBy)) ?? "Unknown",
    createdAt: toIso(link.createdAt)!,
    expiresAt: toIso(link.expiresAt ?? null),
    revokedAt: toIso(link.revokedAt ?? null),
    lastAccessedAt: toIso(link.lastAccessedAt ?? null),
    state: computeShareLinkState(link, now),
  }));
}

export async function revokeShareLink(id: string, actor: Actor, now = new Date()): Promise<void> {
  await connectDB();
  const link = await ShareLink.findById(id).exec();
  if (!link) {
    throw new AppError("NOT_FOUND", "Share link not found.");
  }
  if (link.revokedAt) {
    return;
  }
  link.revokedAt = now;
  await link.save();

  await logAudit({
    actorId: actor.id,
    action: "SHARE_REVOKE",
    entity: "shareLink",
    entityId: toId(link._id),
    summary: `Revoked share link "${link.label}"`,
  });
}

/** The live link's path, for admins who need to copy it or show its QR code again. */
export async function getShareLinkPath(id: string, now = new Date()): Promise<{ path: string }> {
  await connectDB();
  const link = await ShareLink.findById(id).select("+token").lean().exec();
  if (!link) {
    throw new AppError("NOT_FOUND", "Share link not found.");
  }
  if (computeShareLinkState(link, now) !== "active") {
    throw new AppError("CONFLICT", "This link no longer works. Create a new one.");
  }
  if (!link.token) {
    throw new AppError(
      "NOT_FOUND",
      "This link was created before links could be shown again. Create a new one.",
    );
  }
  return { path: `/share/${link.token}` };
}

/** Remove a link for good. A live link stops working immediately. */
export async function deleteShareLink(id: string, actor: Actor, now = new Date()): Promise<void> {
  await connectDB();
  const link = await ShareLink.findById(id).lean().exec();
  if (!link) {
    throw new AppError("NOT_FOUND", "Share link not found.");
  }
  const wasLive = computeShareLinkState(link, now) === "active";

  // Record first: if the audit write fails, nothing has been deleted yet.
  await logAudit({
    actorId: actor.id,
    action: "SHARE_DELETE",
    entity: "shareLink",
    entityId: toId(link._id),
    summary: `Deleted share link "${link.label}"${wasLive ? " (it was live and stopped working)" : ""}`,
  });
  await ShareLink.deleteOne({ _id: link._id }).exec();
}

export async function resolveShareToken(
  token: string,
  now = new Date(),
): Promise<{ id: string } | null> {
  const trimmed = token.trim();
  if (!trimmed) return null;

  await connectDB();
  const tokenHash = hashShareToken(trimmed);
  const link = await ShareLink.findOne({ tokenHash }).exec();
  if (!link) return null;

  const state = computeShareLinkState(link, now);
  if (state !== "active") return null;

  const last = link.lastAccessedAt?.getTime() ?? 0;
  if (!link.lastAccessedAt || now.getTime() - last >= MINUTE_MS) {
    link.lastAccessedAt = now;
    await link.save();
  }

  return { id: toId(link._id) };
}
