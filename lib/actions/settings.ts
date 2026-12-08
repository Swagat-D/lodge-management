"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/_run";
import { requirePermission } from "@/lib/auth/guards";
import { dismissSetup } from "@/lib/services/onboarding";
import { updateSettings } from "@/lib/services/settings";
import { settingsSchema } from "@/lib/validation/settings";

export async function updateSettingsAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("settings:manage");
    const parsed = settingsSchema.parse(input);
    const settings = await updateSettings(
      {
        lodgeName: parsed.lodgeName,
        address: parsed.address && parsed.address.length > 0 ? parsed.address : null,
        phone: parsed.phone && parsed.phone.length > 0 ? parsed.phone : null,
        timezone: parsed.timezone,
        checkoutTime: parsed.checkoutTime,
      },
      actor,
    );
    revalidatePath("/", "layout");
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return settings;
  });
}

export async function dismissSetupAction() {
  return runAction(async () => {
    const actor = await requirePermission("settings:manage");
    const settings = await dismissSetup(actor);
    revalidatePath("/dashboard");
    return settings;
  });
}
