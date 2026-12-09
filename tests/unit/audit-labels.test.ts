import { describe, expect, it } from "vitest";
import type { AuditAction } from "@/lib/db/models/audit-log";
import { AUDIT_LABELS } from "@/lib/utils/audit-labels";

const ALL_ACTIONS: AuditAction[] = [
  "LOGIN",
  "LOGOUT",
  "USER_CREATE",
  "USER_UPDATE",
  "USER_DEACTIVATE",
  "USER_PASSWORD_RESET",
  "FLOOR_CREATE",
  "FLOOR_UPDATE",
  "FLOOR_ARCHIVE",
  "ROOM_CREATE",
  "ROOM_UPDATE",
  "ROOM_ARCHIVE",
  "ROOM_BULK_CREATE",
  "ROOM_MAINTENANCE",
  "STAY_CHECK_IN",
  "STAY_UPDATE",
  "STAY_GUEST_ADD",
  "STAY_GUEST_REMOVE",
  "STAY_EXTEND",
  "STAY_MOVE",
  "STAY_CHECK_OUT",
  "STAY_CANCEL",
  "SHARE_CREATE",
  "SHARE_REVOKE",
  "SHARE_DELETE",
  "SETTINGS_UPDATE",
  "EXPORT_GUESTS",
];

describe("AUDIT_LABELS", () => {
  it("every action in the union has a label and a category", () => {
    for (const action of ALL_ACTIONS) {
      const entry = AUDIT_LABELS[action];
      expect(entry.label.length).toBeGreaterThan(0);
      expect(["stay", "layout", "user", "share", "auth", "settings", "export"]).toContain(
        entry.category,
      );
    }
    expect(Object.keys(AUDIT_LABELS).sort()).toEqual([...ALL_ACTIONS].sort());
  });
});
