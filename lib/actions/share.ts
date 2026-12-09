"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/_run";
import { requirePermission } from "@/lib/auth/guards";
import {
  createShareLink,
  deleteShareLink,
  getShareLinkPath,
  revokeShareLink,
} from "@/lib/services/share-links";
import { createShareLinkSchema, revokeShareLinkSchema } from "@/lib/validation/share";

export async function createShareLinkAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("share:manage");
    const parsed = createShareLinkSchema.parse(input);
    const created = await createShareLink(
      { label: parsed.label, expiresInDays: parsed.expiresInDays },
      actor,
    );
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return created;
  });
}

export async function revokeShareLinkAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("share:manage");
    const parsed = revokeShareLinkSchema.parse(input);
    await revokeShareLink(parsed.id, actor);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
  });
}

export async function getShareLinkPathAction(input: unknown) {
  return runAction(async () => {
    await requirePermission("share:manage");
    const parsed = revokeShareLinkSchema.parse(input);
    return getShareLinkPath(parsed.id);
  });
}

export async function deleteShareLinkAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("share:manage");
    const parsed = revokeShareLinkSchema.parse(input);
    await deleteShareLink(parsed.id, actor);
    revalidatePath("/settings");
    revalidatePath("/dashboard");
  });
}
