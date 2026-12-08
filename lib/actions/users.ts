"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/_run";
import { requirePermission } from "@/lib/auth/guards";
import { createUser, resetPassword, updateUser } from "@/lib/services/users";
import { createUserSchema, resetPasswordSchema, updateUserSchema } from "@/lib/validation/users";

export async function createUserAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("user:manage");
    const parsed = createUserSchema.parse(input);
    const user = await createUser(parsed, actor);
    revalidatePath("/users");
    return user;
  });
}

export async function updateUserAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("user:manage");
    const parsed = updateUserSchema.parse(input);
    const { id, ...patch } = parsed;
    const user = await updateUser(id, patch, actor);
    revalidatePath("/users");
    return user;
  });
}

export async function resetPasswordAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("user:manage");
    const parsed = resetPasswordSchema.parse(input);
    await resetPassword(parsed.id, parsed.password, actor);
    revalidatePath("/users");
  });
}
