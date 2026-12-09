import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

function isPublicPath(pathname: string): boolean {
  if (pathname === "/login" || pathname === "/design" || pathname === "/offline") return true;
  if (pathname.startsWith("/share/")) return true;
  if (pathname === "/manifest.webmanifest" || pathname === "/sw.js") return true;
  if (pathname.startsWith("/icons/")) return true;
  // API routes enforce auth themselves (401 JSON), so the proxy must not HTML-redirect them.
  if (pathname.startsWith("/api/")) return true;
  return false;
}

function withSecurityHeaders(response: NextResponse, pathname: string): NextResponse {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set(
    "Referrer-Policy",
    pathname.startsWith("/share/") ? "no-referrer" : "strict-origin-when-cross-origin",
  );
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production" && process.env.E2E !== "1") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload",
    );
  }
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (!isPublicPath(pathname)) {
    const session = request.cookies.get(SESSION_COOKIE)?.value;
    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return withSecurityHeaders(NextResponse.redirect(loginUrl), pathname);
    }
  }

  return withSecurityHeaders(NextResponse.next(), pathname);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
