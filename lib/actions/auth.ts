"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/actions/_run";
import { loginLimiter } from "@/lib/auth/rate-limit";
import { createSession, destroySession, getSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors";
import { authenticate } from "@/lib/services/auth";
import { logAudit } from "@/lib/services/audit";
import { loginSchema } from "@/lib/validation/auth";

function safeRedirectTo(next: string | undefined): string {
  if (next && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return "/dashboard";
}

export async function loginAction(input: unknown) {
  return runAction(async () => {
    const parsed = loginSchema.parse(input);
    const headerStore = await headers();
    const forwarded = headerStore.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "local";
    const key = `${parsed.email}|${ip}`;

    if (!loginLimiter.check(key)) {
      throw new AppError("RATE_LIMITED", "Too many attempts. Try again in 15 minutes.");
    }

    let user;
    try {
      user = await authenticate(parsed.email, parsed.password);
    } catch (error) {
      loginLimiter.fail(key);
      throw error;
    }

    await createSession(user.id);
    await logAudit({
      actorId: user.id,
      action: "LOGIN",
      entity: "session",
      summary: "Signed in",
    });
    loginLimiter.reset(key);

    return { redirectTo: safeRedirectTo(parsed.next) };
  });
}

export async function logoutAction() {
  const user = await getSessionUser();
  if (user) {
    await logAudit({
      actorId: user.id,
      action: "LOGOUT",
      entity: "session",
      summary: "Signed out",
    });
  }
  await destroySession();
  redirect("/login");
}
