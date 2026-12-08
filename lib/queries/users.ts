import "server-only";

import { requirePagePermission } from "@/lib/auth/guards";
import type { UserView } from "@/lib/dto/users";
import { listUsers } from "@/lib/services/users";
import type { Role, SessionUser } from "@/lib/types";

export type UsersPageData = {
  users: UserView[];
  actor: SessionUser;
  assignableRoles: Role[];
};

export async function getUsersPageData(): Promise<UsersPageData> {
  const actor = await requirePagePermission("user:manage");
  const users = await listUsers(actor);
  const assignableRoles: Role[] =
    actor.role === "SUPER_ADMIN" ? ["SUPER_ADMIN", "ADMIN", "STAFF"] : ["STAFF"];
  return { users, actor, assignableRoles };
}
