import type { Role } from "@/lib/types";

export const PERMISSIONS = {
  "dashboard:read": ["SUPER_ADMIN", "ADMIN", "STAFF"],
  "report:read": ["SUPER_ADMIN", "ADMIN", "STAFF"],
  "report:guests": ["SUPER_ADMIN", "ADMIN"],
  "guest:read": ["SUPER_ADMIN", "ADMIN"],
  "stay:write": ["SUPER_ADMIN", "ADMIN"],
  "layout:manage": ["SUPER_ADMIN", "ADMIN"],
  "user:manage": ["SUPER_ADMIN", "ADMIN"],
  "share:manage": ["SUPER_ADMIN", "ADMIN"],
  "settings:manage": ["SUPER_ADMIN", "ADMIN"],
  "audit:read": ["SUPER_ADMIN", "ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, perm: Permission): boolean {
  return (PERMISSIONS[perm] as readonly Role[]).includes(role);
}
