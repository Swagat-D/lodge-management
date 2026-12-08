export const SESSION_COOKIE = "lodge_session";

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && process.env.E2E !== "1",
    path: "/",
    expires: expiresAt,
  };
}
