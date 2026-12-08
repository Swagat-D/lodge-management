import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { User } from "@/lib/db/models/user";
import { dismissSetup, getSetupStatus } from "@/lib/services/onboarding";
import { getSettings, updateSettings } from "@/lib/services/settings";

async function createAdminActor() {
  const user = await User.create({
    name: "Admin",
    email: "admin-onboarding@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  return { id: String(user._id), role: "ADMIN" as const };
}

describe("onboarding", () => {
  it("empty lodge → 0/4", async () => {
    await getSettings();
    const status = await getSetupStatus();
    expect(status.completed).toBe(0);
    expect(status.total).toBe(4);
    expect(status.isComplete).toBe(false);
    expect(status.steps.every((step) => !step.done)).toBe(true);
  });

  it("after profile + room → required done", async () => {
    const actor = await createAdminActor();
    await getSettings();
    await updateSettings({ lodgeName: "Moonlight Lodge" }, actor);

    const floor = await Floor.create({
      name: "First",
      level: 1,
      sortOrder: 1,
      isArchived: false,
    });
    await Room.create({
      number: "101",
      floorId: floor._id,
      type: "DOUBLE",
      capacity: 2,
      amenities: [],
      isUnderMaintenance: false,
      isArchived: false,
      sortOrder: 1,
    });

    const status = await getSetupStatus();
    expect(status.steps.find((s) => s.key === "profile")?.done).toBe(true);
    expect(status.steps.find((s) => s.key === "rooms")?.done).toBe(true);
    expect(status.completed).toBe(2);
  });

  it("staff user marks staff step", async () => {
    await getSettings();
    await User.create({
      name: "Sam",
      email: "staff-onboarding@lodge.test",
      passwordHash: await hashPassword("Password123!"),
      role: "STAFF",
      isActive: true,
    });

    const status = await getSetupStatus();
    expect(status.steps.find((s) => s.key === "staff")?.done).toBe(true);
  });

  it("dismiss persists", async () => {
    const actor = await createAdminActor();
    await getSettings();
    await dismissSetup(actor);
    const status = await getSetupStatus();
    expect(status.dismissed).toBe(true);
    const settings = await getSettings();
    expect(settings.setupDismissedAt).toBeTruthy();
  });
});
