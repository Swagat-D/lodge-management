import "server-only";

import { requirePagePermission } from "@/lib/auth/guards";
import type { ShareLinkView } from "@/lib/dto/share";
import { listShareLinks } from "@/lib/services/share-links";

export async function listShareLinksForSettings(): Promise<ShareLinkView[]> {
  await requirePagePermission("share:manage");
  return listShareLinks();
}
