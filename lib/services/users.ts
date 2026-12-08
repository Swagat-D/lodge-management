import { hashPassword } from "@/lib/auth/password";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user";
import { toId, toIso } from "@/lib/db/serialize";
import type { UserView } from "@/lib/dto/users";
import { AppError } from "@/lib/errors";
import { deleteSessionsForUser } from "@/lib/services/auth";
import { logAudit } from "@/lib/services/audit";
import type { Actor, Role } from "@/lib/types";

const ROLE_ORDER: Record<Role, number> = {
  SUPER_ADMIN: 0,
  ADMIN: 1,
  STAFF: 2,
};

function toUserView(doc: {
  _id: unknown;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
}): UserView {
  return {
    id: toId(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    isActive: doc.isActive,
    lastLoginAt: toIso(doc.lastLoginAt ?? null),
    createdAt: toIso(doc.createdAt)!,
  };
}

function assertCanManageTarget(actor: Actor, targetRole: Role) {
  if (actor.role === "SUPER_ADMIN") return;
  if (actor.role === "ADMIN" && targetRole === "STAFF") return;
  throw new AppError("FORBIDDEN", "Admins can only manage staff accounts.");
}

function assertCanAssignRole(actor: Actor, role: Role) {
  if (actor.role === "SUPER_ADMIN") return;
  if (actor.role === "ADMIN" && role === "STAFF") return;
  throw new AppError("FORBIDDEN", "Admins can only create staff accounts.");
}

export async function listUsers(actor: Actor): Promise<UserView[]> {
  void actor;
  await connectDB();
  const users = await User.find({}).select("-passwordHash").lean().exec();

  return users.map(toUserView).sort((a, b) => {
    const byRole = ROLE_ORDER[a.role] - ROLE_ORDER[b.role];
    if (byRole !== 0) return byRole;
    return a.name.localeCompare(b.name);
  });
}

export async function createUser(
  input: { name: string; email: string; role: Role; password: string },
  actor: Actor,
): Promise<UserView> {
  assertCanAssignRole(actor, input.role);
  await connectDB();

  const email = input.email.trim().toLowerCase();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw new AppError("CONFLICT", "A user with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);
  let created;
  try {
    created = await User.create({
      name: input.name.trim(),
      email,
      role: input.role,
      passwordHash,
      isActive: true,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", "A user with this email already exists.");
    }
    throw error;
  }

  const view = toUserView(created);
  const roleWord =
    view.role === "STAFF" ? "staff" : view.role === "ADMIN" ? "admin" : "super admin";
  await logAudit({
    actorId: actor.id,
    action: "USER_CREATE",
    entity: "user",
    entityId: view.id,
    summary: `Created ${roleWord} user ${view.email}`,
  });
  return view;
}

export async function updateUser(
  id: string,
  patch: { name?: string; role?: Role; isActive?: boolean },
  actor: Actor,
): Promise<UserView> {
  await connectDB();
  const user = await User.findById(id);
  if (!user) {
    throw new AppError("NOT_FOUND", "User not found.");
  }

  const changingSelf = actor.id === toId(user._id);
  if (changingSelf && (patch.role !== undefined || patch.isActive !== undefined)) {
    throw new AppError("FORBIDDEN", "You can't change your own role or status.");
  }

  assertCanManageTarget(actor, user.role);

  if (patch.role !== undefined) {
    assertCanAssignRole(actor, patch.role);
  }

  const willDeactivate =
    patch.isActive === false && user.isActive === true && user.role === "SUPER_ADMIN";
  if (willDeactivate) {
    const activeSuperAdmins = await User.countDocuments({
      role: "SUPER_ADMIN",
      isActive: true,
      _id: { $ne: user._id },
    });
    if (activeSuperAdmins === 0) {
      throw new AppError("CONFLICT", "At least one active super admin is required.");
    }
  }

  if (patch.role !== undefined && user.role === "SUPER_ADMIN" && patch.role !== "SUPER_ADMIN") {
    const activeSuperAdmins = await User.countDocuments({
      role: "SUPER_ADMIN",
      isActive: true,
      _id: { $ne: user._id },
    });
    if (activeSuperAdmins === 0 && user.isActive) {
      throw new AppError("CONFLICT", "At least one active super admin is required.");
    }
  }

  const deactivating = patch.isActive === false && user.isActive === true;
  if (patch.name !== undefined) user.name = patch.name.trim();
  if (patch.role !== undefined) user.role = patch.role;
  if (patch.isActive !== undefined) user.isActive = patch.isActive;
  await user.save();

  if (deactivating) {
    await deleteSessionsForUser(toId(user._id));
    await logAudit({
      actorId: actor.id,
      action: "USER_DEACTIVATE",
      entity: "user",
      entityId: toId(user._id),
      summary: `Deactivated user ${user.email}`,
    });
  } else {
    await logAudit({
      actorId: actor.id,
      action: "USER_UPDATE",
      entity: "user",
      entityId: toId(user._id),
      summary: `Updated user ${user.email}`,
    });
  }

  return toUserView(user);
}

export async function resetPassword(id: string, newPassword: string, actor: Actor): Promise<void> {
  await connectDB();
  const user = await User.findById(id);
  if (!user) {
    throw new AppError("NOT_FOUND", "User not found.");
  }
  assertCanManageTarget(actor, user.role);

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  await deleteSessionsForUser(toId(user._id));
  await logAudit({
    actorId: actor.id,
    action: "USER_PASSWORD_RESET",
    entity: "user",
    entityId: toId(user._id),
    summary: `Reset password for ${user.email}`,
  });
}
