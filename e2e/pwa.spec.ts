import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("pwa", () => {
  test.use({ storageState: AUTH.admin });

  test("manifest is valid", async ({ request }) => {
    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest.display).toBe("standalone");
    const icons = manifest.icons as { src: string; sizes: string; purpose?: string }[];
    expect(icons.some((i) => i.sizes === "192x192")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512")).toBe(true);
    expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
    for (const icon of icons) {
      const img = await request.get(icon.src);
      expect(img.status()).toBe(200);
      expect(img.headers()["content-type"]).toContain("image/png");
    }
  });

  test("service worker registers", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    const ready = await page.evaluate(() =>
      navigator.serviceWorker.ready.then(() => true).catch(() => false),
    );
    expect(ready).toBe(true);
  });

  test("service worker never caches private pages", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto("/stays");
    await page.goto("/reports");
    await page.goto("/dashboard");
    const card = page.getByTestId("room-card-101").filter({ visible: true });
    await expect(card).toBeVisible();
    const roomId = await card.getAttribute("data-room-id");
    if (roomId) await page.goto(`/rooms/${roomId}`);

    const cached = await page.evaluate(async () => {
      const keys = await caches.keys();
      const urls: string[] = [];
      for (const key of keys) {
        const cache = await caches.open(key);
        for (const req of await cache.keys()) urls.push(req.url);
      }
      return urls;
    });

    for (const url of cached) {
      const path = new URL(url).pathname;
      expect(path.startsWith("/dashboard")).toBe(false);
      expect(path.startsWith("/stays")).toBe(false);
      expect(path.startsWith("/rooms")).toBe(false);
      expect(path.startsWith("/reports")).toBe(false);
      expect(path.startsWith("/api")).toBe(false);
      expect(path.startsWith("/share")).toBe(false);
      expect(path.startsWith("/users")).toBe(false);
      expect(url.includes("_rsc")).toBe(false);
    }
  });

  test("offline navigation shows offline page", async ({ page, context }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Ensure offline fallback is cached
    await page.evaluate(async () => {
      const cache = await caches.open("lodge-static-v1");
      await cache.add("/offline");
    });
    await context.setOffline(true);
    await page.goto("/reports", { waitUntil: "commit" }).catch(() => undefined);
    await expect(page.getByTestId("offline-page")).toBeVisible({ timeout: 10_000 });
    await context.setOffline(false);
  });

  test("offline banner appears in-app", async ({ page, context }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await context.setOffline(true);
    await expect(page.getByTestId("offline-banner")).toBeVisible();
    await expect(page.getByText("You're offline. Showing the last loaded data.")).toBeVisible();
    await context.setOffline(false);
  });

  test("install row hidden when no prompt available", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/more");
    await expect(page.getByTestId("install-app")).toHaveCount(0);
  });

  test("offline page a11y and screenshot", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "skip tablet");
    await page.goto("/offline");
    await expect(page.getByTestId("offline-page")).toBeVisible();
    await expectNoA11yViolations(page);
    await runUiQa(page, { shell: false });
    await snap(page, "offline");
  });
});
