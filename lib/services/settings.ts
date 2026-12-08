import { cache } from "react";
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

/** Deduped per request: layout, page, setup status and today all ask for it. */
export const getSettings = cache(async (): Promise<SettingsView> => {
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
});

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
  const before = await Settings.findOne({ key: "lodge" }).lean();

  const changedKeys: string[] = [];
  if (input.lodgeName !== undefined && input.lodgeName !== before?.lodgeName) {
    changedKeys.push("lodgeName");
  }
  if (input.address !== undefined && (input.address ?? null) !== (before?.address ?? null)) {
    changedKeys.push("address");
  }
  if (input.phone !== undefined && (input.phone ?? null) !== (before?.phone ?? null)) {
    changedKeys.push("phone");
  }
  if (input.timezone !== undefined && input.timezone !== before?.timezone) {
    changedKeys.push("timezone");
  }
  if (input.checkoutTime !== undefined && input.checkoutTime !== before?.checkoutTime) {
    changedKeys.push("checkoutTime");
  }
  if (input.setupDismissedAt !== undefined) {
    const beforeDismissed = before?.setupDismissedAt?.getTime() ?? null;
    const nextDismissed = input.setupDismissedAt?.getTime() ?? null;
    if (beforeDismissed !== nextDismissed) {
      changedKeys.push("setupDismissedAt");
    }
  }

  const $set: Record<string, unknown> = {
    ...(input.lodgeName !== undefined ? { lodgeName: input.lodgeName } : {}),
    ...(input.address !== undefined && input.address !== null ? { address: input.address } : {}),
    ...(input.phone !== undefined && input.phone !== null ? { phone: input.phone } : {}),
    ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
    ...(input.checkoutTime !== undefined ? { checkoutTime: input.checkoutTime } : {}),
    ...(input.setupDismissedAt !== undefined ? { setupDismissedAt: input.setupDismissedAt } : {}),
  };
  const $unset: Record<string, ""> = {
    ...(input.address === null ? { address: "" } : {}),
    ...(input.phone === null ? { phone: "" } : {}),
    ...(input.setupDismissedAt === null ? { setupDismissedAt: "" } : {}),
  };

  const doc = await Settings.findOneAndUpdate(
    { key: "lodge" },
    {
      ...(Object.keys($set).length > 0 ? { $set } : {}),
      ...(Object.keys($unset).length > 0 ? { $unset } : {}),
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
    meta: { changedKeys },
  });

  return mapSettings(doc);
}
