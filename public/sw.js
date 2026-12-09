/* keep in sync with lib/pwa/sw-rules.ts */
const CACHE = "lodge-static-v1";
const PRECACHE = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png"];

function classifyRequest({ url, method, mode, headers }) {
  if (String(method).toUpperCase() !== "GET") return "passthrough";
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "passthrough";
  }
  if (parsed.origin !== self.location.origin) return "passthrough";
  if (mode === "navigate") return "navigate-network-only";
  const rsc = headers && typeof headers.get === "function" ? headers.get("RSC") : null;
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

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const decision = classifyRequest({
    url: request.url,
    method: request.method,
    mode: request.mode,
    headers: request.headers,
  });

  if (decision === "passthrough") return;

  if (decision === "navigate-network-only") {
    event.respondWith(
      fetch(request).catch(() => caches.match("/offline").then((res) => res || Response.error())),
    );
    return;
  }

  // static-cache-first
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    }),
  );
});
