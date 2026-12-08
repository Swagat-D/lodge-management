import { connectDB } from "@/lib/db/connect";
import { Settings } from "@/lib/db/models/settings";
import { toId, toIso } from "@/lib/db/serialize";
import type { Actor } from "@/lib/types";
import { logAudit } from "@/lib/services/audit";

export type SettingsView = {
  id: string;
  key: string;
  lodgeName: string;
  address: string | null;
  phone: string | null;
  timezone: string;
  checkoutTime: string;
  setupDismissedAt: string | null;
};

function mapSettings(doc: {
  _id: unknown;
  key: string;
  lodgeName: string;
  address?: string;
  phone?: string;
  timezone: string;
  checkoutTime: string;
  setupDismissedAt?: Date;
}): SettingsView {
  return {
    id: toId(doc._id),
    key: doc.key,
    lodgeName: doc.lodgeName,
    address: doc.address ?? null,
    phone: doc.phone ?? null,
    timezone: doc.timezone,
    checkoutTime: doc.checkoutTime,
    setupDismissedAt: toIso(doc.setupDismissedAt),
  };
}

export async function getSettings(): Promise<SettingsView> {
  await connectDB();
  let doc = await Settings.findOne({ key: "lodge" }).lean();
  if (!doc) {
    await Settings.create({ key: "lodge" });
    doc = await Settings.findOne({ key: "lodge" }).lean();
  }
  if (!doc) {
    throw new Error("Failed to create settings singleton");
  }
  return mapSettings(doc);
}

export type UpdateSettingsInput = {
  lodgeName?: string;
  address?: string | null;
  phone?: string | null;
  timezone?: string;
  checkoutTime?: string;
  setupDismissedAt?: Date | null;
};

export async function updateSettings(
  input: UpdateSettingsInput,
  actor: Actor,
): Promise<SettingsView> {
  await connectDB();
  const doc = await Settings.findOneAndUpdate(
    { key: "lodge" },
    {
      $set: {
        ...(input.lodgeName !== undefined ? { lodgeName: input.lodgeName } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        ...(input.checkoutTime !== undefined ? { checkoutTime: input.checkoutTime } : {}),
        ...(input.setupDismissedAt !== undefined
          ? { setupDismissedAt: input.setupDismissedAt }
          : {}),
      },
      $setOnInsert: { key: "lodge" },
    },
    { returnDocument: "after", upsert: true },
  ).lean();

  if (!doc) {
    throw new Error("Failed to update settings");
  }

  await logAudit({
    actorId: actor.id,
    action: "SETTINGS_UPDATE",
    entity: "settings",
    entityId: toId(doc._id),
    summary: "Updated lodge settings",
  });

  return mapSettings(doc);
}
