import "server-only";

import { requirePagePermission } from "@/lib/auth/guards";
import { getSettings, type SettingsView } from "@/lib/services/settings";

export type SettingsPageData = {
  settings: SettingsView;
};

export async function getSettingsPageData(): Promise<SettingsPageData> {
  await requirePagePermission("settings:manage");
  const settings = await getSettings();
  return { settings };
}
