import type { Role } from "@/lib/types";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function roleLabel(role: Role): string {
  return role.replaceAll("_", " ");
}

export function canActorManageUser(
  actorRole: Role,
  actorId: string,
  target: { id: string; role: Role },
) {
  if (actorRole === "SUPER_ADMIN") return true;
  if (actorRole === "ADMIN" && target.role === "STAFF") return true;
  return false;
}

export function assignableRolesFor(actorRole: Role): Role[] {
  return actorRole === "SUPER_ADMIN" ? ["SUPER_ADMIN", "ADMIN", "STAFF"] : ["STAFF"];
}

export function roleChipClass(role: Role): string {
  return role === "STAFF"
    ? "text-muted-foreground border-border"
    : "text-brand border-brand/30 bg-[color-mix(in_oklch,var(--brand)_6%,var(--card))]";
}
