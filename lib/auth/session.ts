import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/cookie";
import {
  createSessionRecord,
  deleteSessionByToken,
  getUserBySessionToken,
} from "@/lib/services/auth";
import type { SessionUser } from "@/lib/types";

export async function createSession(userId: string): Promise<void> {
  const headerStore = await headers();
  const userAgent = headerStore.get("user-agent") ?? undefined;
  const { token, expiresAt } = await createSessionRecord(userId, userAgent);
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions(expiresAt));
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
});

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await deleteSessionByToken(token);
  }
  cookieStore.delete(SESSION_COOKIE);
}
