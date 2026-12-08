import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { User } from "@/lib/db/models/user";
import { Session } from "@/lib/db/models/session";
import {
  authenticate,
  createSessionRecord,
  deleteSessionsForUser,
  getUserBySessionToken,
} from "@/lib/services/auth";
import { listAudit, logAudit } from "@/lib/services/audit";
import { getSettings } from "@/lib/services/settings";
import { AppError } from "@/lib/errors";

async function createActiveUser(email = "admin@lodge.test") {
  return User.create({
    name: "Asha Admin",
    email,
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
}

describe("auth service", () => {
  it("authenticate succeeds with correct password and updates lastLoginAt", async () => {
    const user = await createActiveUser();
    expect(user.lastLoginAt).toBeUndefined();
    const sessionUser = await authenticate("admin@lodge.test", "Password123!");
    expect(sessionUser.email).toBe("admin@lodge.test");
    const refreshed = await User.findById(user._id);
    expect(refreshed?.lastLoginAt).toBeInstanceOf(Date);
  });

  it("authenticate rejects wrong password, unknown email, inactive user with the same message", async () => {
    await createActiveUser();
    await User.create({
      name: "Inactive",
      email: "inactive@lodge.test",
      passwordHash: await hashPassword("Password123!"),
      role: "STAFF",
      isActive: false,
    });

    const message = "Invalid email or password.";
    await expect(authenticate("admin@lodge.test", "nope")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      message,
    });
    await expect(authenticate("missing@lodge.test", "Password123!")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      message,
    });
    await expect(authenticate("inactive@lodge.test", "Password123!")).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
      message,
    });
    expect(AppError).toBeTruthy();
  });

  it("session token round-trips to user; stored tokenHash ≠ token", async () => {
    const user = await createActiveUser();
    const { token } = await createSessionRecord(String(user._id), "vitest");
    const session = await Session.findOne({ userId: user._id });
    expect(session?.tokenHash).toBeTruthy();
    expect(session?.tokenHash).not.toBe(token);
    const sessionUser = await getUserBySessionToken(token);
    expect(sessionUser?.id).toBe(String(user._id));
  });

  it("expired session returns null", async () => {
    const user = await createActiveUser();
    const { token } = await createSessionRecord(String(user._id));
    await Session.updateOne(
      { userId: user._id },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
    expect(await getUserBySessionToken(token)).toBeNull();
  });

  it("deleteSessionsForUser removes all sessions", async () => {
    const user = await createActiveUser();
    await createSessionRecord(String(user._id));
    await createSessionRecord(String(user._id));
    expect(await Session.countDocuments({ userId: user._id })).toBe(2);
    await deleteSessionsForUser(String(user._id));
    expect(await Session.countDocuments({ userId: user._id })).toBe(0);
  });

  it("logAudit writes and listAudit filters by action and paginates", async () => {
    const user = await createActiveUser();
    await logAudit({
      actorId: String(user._id),
      action: "LOGIN",
      entity: "session",
      summary: "Signed in",
    });
    await logAudit({
      actorId: String(user._id),
      action: "LOGOUT",
      entity: "session",
      summary: "Signed out",
    });
    await logAudit({
      actorId: String(user._id),
      action: "LOGIN",
      entity: "session",
      summary: "Signed in again",
    });

    const page1 = await listAudit({ page: 1, pageSize: 1, action: "LOGIN" });
    expect(page1.total).toBe(2);
    expect(page1.items).toHaveLength(1);
    expect(page1.items[0]?.action).toBe("LOGIN");

    const page2 = await listAudit({ page: 2, pageSize: 1, action: "LOGIN" });
    expect(page2.items).toHaveLength(1);
    expect(page2.items[0]?.summary).not.toBe(page1.items[0]?.summary);
  });

  it("getSettings creates the default singleton once", async () => {
    const first = await getSettings();
    const second = await getSettings();
    expect(first.key).toBe("lodge");
    expect(first.lodgeName).toBe("My Lodge");
    expect(second.id).toBe(first.id);
  });
});
