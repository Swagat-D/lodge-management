import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { AuditLog } from "@/lib/db/models/audit-log";
import { Session } from "@/lib/db/models/session";
import { User } from "@/lib/db/models/user";
import { AppError } from "@/lib/errors";
import { createSessionRecord } from "@/lib/services/auth";
import { createUser, listUsers, resetPassword, updateUser } from "@/lib/services/users";
import type { Actor } from "@/lib/types";

async function seedActors() {
  const superAdmin = await User.create({
    name: "Super Admin",
    email: "superadmin@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "SUPER_ADMIN",
    isActive: true,
  });
  const admin = await User.create({
    name: "Asha Admin",
    email: "admin@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  const staff = await User.create({
    name: "Sam Staff",
    email: "staff@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "STAFF",
    isActive: true,
  });
  return {
    superAdmin: { id: String(superAdmin._id), role: "SUPER_ADMIN" as const } satisfies Actor,
    admin: { id: String(admin._id), role: "ADMIN" as const } satisfies Actor,
    staff: { id: String(staff._id), role: "STAFF" as const } satisfies Actor,
    staffId: String(staff._id),
    adminId: String(admin._id),
    superAdminId: String(superAdmin._id),
  };
}

describe("users service", () => {
  it("super admin can create admin and staff", async () => {
    const { superAdmin } = await seedActors();
    const adminUser = await createUser(
      {
        name: "New Admin",
        email: "new.admin@lodge.test",
        role: "ADMIN",
        password: "Password123!",
      },
      superAdmin,
    );
    const staffUser = await createUser(
      {
        name: "New Staff",
        email: "new.staff@lodge.test",
        role: "STAFF",
        password: "Password123!",
      },
      superAdmin,
    );
    expect(adminUser.role).toBe("ADMIN");
    expect(staffUser.role).toBe("STAFF");
  });

  it("admin can create staff but not admin", async () => {
    const { admin } = await seedActors();
    const staffUser = await createUser(
      {
        name: "Desk Staff",
        email: "desk@lodge.test",
        role: "STAFF",
        password: "Password123!",
      },
      admin,
    );
    expect(staffUser.role).toBe("STAFF");
    await expect(
      createUser(
        {
          name: "Nope",
          email: "nope@lodge.test",
          role: "ADMIN",
          password: "Password123!",
        },
        admin,
      ),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "Admins can only create staff accounts.",
    });
    expect(AppError).toBeTruthy();
  });

  it("duplicate email → CONFLICT", async () => {
    const { superAdmin } = await seedActors();
    await expect(
      createUser(
        {
          name: "Dup",
          email: "admin@lodge.test",
          role: "STAFF",
          password: "Password123!",
        },
        superAdmin,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "A user with this email already exists.",
    });
  });

  it("admin cannot edit another admin", async () => {
    const { admin, adminId } = await seedActors();
    const otherAdmin = await User.create({
      name: "Other Admin",
      email: "other.admin@lodge.test",
      passwordHash: await hashPassword("Password123!"),
      role: "ADMIN",
      isActive: true,
    });
    await expect(
      updateUser(String(otherAdmin._id), { name: "Changed" }, admin),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    void adminId;
  });

  it("user cannot deactivate self", async () => {
    const { admin } = await seedActors();
    await expect(updateUser(admin.id, { isActive: false }, admin)).rejects.toMatchObject({
      code: "FORBIDDEN",
      message: "You can't change your own role or status.",
    });
  });

  it("cannot deactivate the last active super admin", async () => {
    const { superAdmin } = await seedActors();
    const second = await User.create({
      name: "Second Super",
      email: "super2@lodge.test",
      passwordHash: await hashPassword("Password123!"),
      role: "SUPER_ADMIN",
      isActive: true,
    });
    await updateUser(String(second._id), { isActive: false }, superAdmin);
    await expect(
      updateUser(
        superAdmin.id,
        { isActive: false },
        {
          id: String(second._id),
          role: "SUPER_ADMIN",
        },
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "At least one active super admin is required.",
    });
  });

  it("deactivation deletes sessions", async () => {
    const { superAdmin, staffId } = await seedActors();
    await createSessionRecord(staffId, "vitest");
    expect(await Session.countDocuments({ userId: staffId })).toBe(1);
    await updateUser(staffId, { isActive: false }, superAdmin);
    expect(await Session.countDocuments({ userId: staffId })).toBe(0);
  });

  it("resetPassword changes hash and deletes sessions", async () => {
    const { superAdmin, staffId } = await seedActors();
    await createSessionRecord(staffId, "vitest");
    const before = await User.findById(staffId);
    await resetPassword(staffId, "NewPass123!", superAdmin);
    const after = await User.findById(staffId);
    expect(after?.passwordHash).not.toBe(before?.passwordHash);
    expect(await verifyPassword("NewPass123!", after!.passwordHash)).toBe(true);
    expect(await Session.countDocuments({ userId: staffId })).toBe(0);
  });

  it("listUsers never includes passwordHash", async () => {
    const { superAdmin } = await seedActors();
    const users = await listUsers(superAdmin);
    expect(users.length).toBeGreaterThan(0);
    for (const user of users) {
      expect(user).not.toHaveProperty("passwordHash");
      expect(Object.keys(user).sort()).toEqual(
        ["createdAt", "email", "id", "isActive", "lastLoginAt", "name", "role"].sort(),
      );
    }
  });

  it("audit log entries contain no password", async () => {
    const { superAdmin } = await seedActors();
    await createUser(
      {
        name: "Audit Staff",
        email: "audit.staff@lodge.test",
        role: "STAFF",
        password: "SecretPass1",
      },
      superAdmin,
    );
    const logs = await AuditLog.find({ action: "USER_CREATE" }).lean();
    expect(logs.length).toBeGreaterThan(0);
    const blob = JSON.stringify(logs);
    expect(blob).not.toContain("SecretPass1");
    expect(blob.toLowerCase()).not.toContain("passwordhash");
  });
});
