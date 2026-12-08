import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { AuditLog } from "@/lib/db/models/audit-log";
import { User } from "@/lib/db/models/user";
import { getSettings, updateSettings } from "@/lib/services/settings";
import { settingsSchema } from "@/lib/validation/settings";

async function createAdminActor() {
  const user = await User.create({
    name: "Admin",
    email: "admin-settings@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  return { id: String(user._id), role: "ADMIN" as const };
}

describe("settings", () => {
  it("invalid timezone rejected", () => {
    const result = settingsSchema.safeParse({
      lodgeName: "Test Lodge",
      timezone: "Not/AZone",
      checkoutTime: "11:00",
    });
    expect(result.success).toBe(false);
  });

  it("checkoutTime format", () => {
    expect(
      settingsSchema.safeParse({
        lodgeName: "Test Lodge",
        timezone: "Asia/Kolkata",
        checkoutTime: "25:00",
      }).success,
    ).toBe(false);
    expect(
      settingsSchema.safeParse({
        lodgeName: "Test Lodge",
        timezone: "Asia/Kolkata",
        checkoutTime: "09:30",
      }).success,
    ).toBe(true);
  });

  it("update writes SETTINGS_UPDATE with changed keys", async () => {
    const actor = await createAdminActor();
    await getSettings();
    await updateSettings(
      {
        lodgeName: "Moonlight Lodge",
        timezone: "Asia/Dubai",
        checkoutTime: "12:00",
      },
      actor,
    );

    const log = await AuditLog.findOne({ action: "SETTINGS_UPDATE" }).lean();
    expect(log).toBeTruthy();
    expect(log?.meta).toEqual({
      changedKeys: ["lodgeName", "timezone", "checkoutTime"],
    });
  });
});
