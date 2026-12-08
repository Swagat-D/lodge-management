import { describe, expect, it } from "vitest";
import { ROLES } from "@/lib/types";
import { PERMISSIONS, can, type Permission } from "@/lib/auth/permissions";

describe("permissions", () => {
  const permissions = Object.keys(PERMISSIONS) as Permission[];

  it.each(
    ROLES.flatMap((role) =>
      permissions.map((perm) => ({
        role,
        perm,
        allowed: (PERMISSIONS[perm] as readonly string[]).includes(role),
      })),
    ),
  )("can($role, $perm) === $allowed", ({ role, perm, allowed }) => {
    expect(can(role, perm)).toBe(allowed);
  });
});
