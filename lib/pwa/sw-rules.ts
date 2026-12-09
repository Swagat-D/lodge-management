export type SwDecision = "navigate-network-only" | "static-cache-first" | "passthrough";

export type ClassifyInput = {
  url: string;
  method: string;
  mode: string;
  headers?: Record<string, string | null | undefined> | Headers;
  /** Page origin for same-origin checks (defaults to the URL's own origin in Node tests). */
  origin?: string;
};

function headerGet(headers: ClassifyInput["headers"], name: string): string | null | undefined {
  if (!headers) return undefined;
  if (typeof (headers as Headers).get === "function") {
    return (headers as Headers).get(name);
  }
  const lower = name.toLowerCase();
  for (const [key, value] of Object.entries(headers as Record<string, string | null | undefined>)) {
    if (key.toLowerCase() === lower) return value;
  }
  return undefined;
}

/** Keep in sync with public/sw.js */
export function classifyRequest(input: ClassifyInput): SwDecision {
  if (input.method.toUpperCase() !== "GET") return "passthrough";

  let parsed: URL;
  try {
    parsed = new URL(input.url);
  } catch {
    return "passthrough";
  }

  const pageOrigin =
    input.origin ??
    (typeof globalThis !== "undefined" &&
    "location" in globalThis &&
    (globalThis as { location?: { origin?: string } }).location?.origin
      ? (globalThis as { location: { origin: string } }).location.origin
      : parsed.origin);

  if (parsed.origin !== pageOrigin) return "passthrough";

  if (input.mode === "navigate") return "navigate-network-only";

  const rsc = headerGet(input.headers, "RSC");
  if (rsc === "1" || parsed.searchParams.has("_rsc")) return "passthrough";

  const path = parsed.pathname;
  if (path.startsWith("/api/") || path.startsWith("/share/")) return "passthrough";

  if (
    path.startsWith("/_next/static/") ||
    path.startsWith("/icons/") ||
    /\.(?:woff2?|ttf|otf)$/i.test(path)
  ) {
    return "static-cache-first";
  }

  return "passthrough";
}

export const SW_STATIC_PREFIXES = ["/_next/static/", "/icons/"] as const;
