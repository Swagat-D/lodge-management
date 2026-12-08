import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { ShareLinkView } from "@/lib/dto/share";
import { getSettings, type SettingsView } from "@/lib/services/settings";
import { listShareLinks } from "@/lib/services/share-links";

export type SettingsPageData = {
  settings: SettingsView;
  canManageShare: boolean;
  shareLinks: ShareLinkView[];
};

export async function getSettingsPageData(): Promise<SettingsPageData> {
  const user = await requirePagePermission("settings:manage");
  const settings = await getSettings();
  const canManageShare = can(user.role, "share:manage");
  const shareLinks = canManageShare ? await listShareLinks() : [];
  return { settings, canManageShare, shareLinks };
}
