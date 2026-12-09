import type { AuditAction } from "@/lib/db/models/audit-log";

export type AuditCategory = "stay" | "layout" | "user" | "share" | "auth" | "settings" | "export";

export type AuditLabel = {
  label: string;
  category: AuditCategory;
};

export const AUDIT_LABELS: Record<AuditAction, AuditLabel> = {
  LOGIN: { label: "Sign-in", category: "auth" },
  LOGOUT: { label: "Sign-out", category: "auth" },
  USER_CREATE: { label: "User created", category: "user" },
  USER_UPDATE: { label: "User updated", category: "user" },
  USER_DEACTIVATE: { label: "User deactivated", category: "user" },
  USER_PASSWORD_RESET: { label: "Password reset", category: "user" },
  FLOOR_CREATE: { label: "Floor added", category: "layout" },
  FLOOR_UPDATE: { label: "Floor updated", category: "layout" },
  FLOOR_ARCHIVE: { label: "Floor archived", category: "layout" },
  ROOM_CREATE: { label: "Room added", category: "layout" },
  ROOM_UPDATE: { label: "Room updated", category: "layout" },
  ROOM_ARCHIVE: { label: "Room archived", category: "layout" },
  ROOM_BULK_CREATE: { label: "Rooms added", category: "layout" },
  ROOM_MAINTENANCE: { label: "Maintenance", category: "layout" },
  STAY_CHECK_IN: { label: "Check-in", category: "stay" },
  STAY_UPDATE: { label: "Stay updated", category: "stay" },
  STAY_GUEST_ADD: { label: "Guest added", category: "stay" },
  STAY_GUEST_REMOVE: { label: "Guest removed", category: "stay" },
  STAY_EXTEND: { label: "Stay extended", category: "stay" },
  STAY_MOVE: { label: "Room move", category: "stay" },
  STAY_CHECK_OUT: { label: "Check-out", category: "stay" },
  STAY_CANCEL: { label: "Stay cancelled", category: "stay" },
  SHARE_CREATE: { label: "Share link created", category: "share" },
  SHARE_REVOKE: { label: "Share link revoked", category: "share" },
  SHARE_DELETE: { label: "Share link deleted", category: "share" },
  SETTINGS_UPDATE: { label: "Settings updated", category: "settings" },
  EXPORT_GUESTS: { label: "Guest export", category: "export" },
};

export const AUDIT_CATEGORIES: {
  id: AuditCategory | "all";
  label: string;
}[] = [
  { id: "all", label: "All" },
  { id: "stay", label: "Stays" },
  { id: "layout", label: "Layout" },
  { id: "user", label: "Users" },
  { id: "share", label: "Sharing" },
  { id: "auth", label: "Sign-ins" },
  { id: "settings", label: "Settings" },
  { id: "export", label: "Exports" },
];

export function actionsForCategory(category: AuditCategory): AuditAction[] {
  return (Object.keys(AUDIT_LABELS) as AuditAction[]).filter(
    (action) => AUDIT_LABELS[action].category === category,
  );
}
