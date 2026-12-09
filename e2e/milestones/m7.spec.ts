import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { startJourney } from "../helpers/journey";
import { AUTH } from "../helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("M7 milestone demo PWA", () => {
  test.use({ storageState: AUTH.admin });

  test("manifest is valid and service worker becomes ready", async ({ page, request }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");

    const response = await request.get("/manifest.webmanifest");
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest.display).toBe("standalone");
    const icons = manifest.icons as { src: string; sizes: string; purpose?: string }[];
    expect(icons.some((i) => i.sizes === "192x192")).toBe(true);
    expect(icons.some((i) => i.sizes === "512x512")).toBe(true);
    expect(icons.some((i) => i.purpose === "maskable")).toBe(true);

    await page.goto("/dashboard");
    const ready = await page.evaluate(() =>
      navigator.serviceWorker.ready.then(() => true).catch(() => false),
    );
    expect(ready).toBe(true);
  });

  test("offline navigation shows offline page then recovers online", async ({
    page,
    context,
  }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.evaluate(async () => {
      const cache = await caches.open("lodge-static-v1");
      await cache.add("/offline");
    });

    await context.setOffline(true);
    await page.goto("/reports", { waitUntil: "commit" }).catch(() => undefined);
    await expect(page.getByTestId("offline-page")).toBeVisible({ timeout: 10_000 });

    await context.setOffline(false);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(
      visibleTestId(page, "reports-page").or(visibleTestId(page, "kpi-strip")),
    ).toBeVisible({
      timeout: 15_000,
    });
  });

  test("service worker cache has no private pages", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/dashboard");
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto("/stays");
    await page.goto("/reports");
    await page.goto("/dashboard");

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
});

test.describe("M7 milestone demo journeys mobile", () => {
  test.use({ storageState: AUTH.admin });

  test("J1–J6 journeys on mobile", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "Mobile-only demo step");
    test.setTimeout(180_000);

    // J1
    {
      const t0 = Date.now();
      await page.goto("/dashboard");
      const journey = startJourney(page);
      await journey.step(visibleTestId(page, "fab-check-in"), "tap");
      await journey.step(visibleTestId(page, "pick-room-105"), "tap");
      await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
      expect(journey.count()).toBeLessThanOrEqual(3);
      await page.keyboard.press("Escape");
      expect(Date.now() - t0).toBeLessThan(60_000);
    }

    // J2
    {
      await page.goto("/dashboard");
      const journey = startJourney(page);
      const card = visibleTestId(page, "room-card-203");
      const box = await card.boundingBox();
      const inView = box !== null && box.y + box.height <= 844 && box.y >= 0;
      if (!inView) {
        await journey.step(visibleTestId(page, "floor-segment-2"), "tap");
      }
      await expect(card).toBeVisible();
      expect(journey.count()).toBeLessThanOrEqual(1);
    }

    // J3
    {
      await page.goto("/dashboard");
      const journey = startJourney(page);
      await journey.step(visibleTestId(page, "today-due-out"), "tap");
      await journey.step(
        visibleTestId(page, "today-row-103").getByRole("button", { name: "Check out" }),
        "tap",
      );
      await journey.step(visibleTestId(page, "confirm-check-out"), "tap");
      expect(journey.count()).toBeLessThanOrEqual(3);
      await expect(visibleTestId(page, "room-card-103")).toHaveAttribute(
        "data-status",
        "AVAILABLE",
        {
          timeout: 10_000,
        },
      );
    }

    // J4
    {
      await page.goto("/dashboard");
      const journey = startJourney(page);
      await journey.step(visibleTestId(page, "bottom-tab-reports"), "tap");
      await expect(visibleTestId(page, "reports-page")).toBeVisible();
      await journey.step(visibleTestId(page, "range-preset-last-month"), "tap");
      await journey.step(visibleTestId(page, "export-menu-mobile"), "tap");
      const downloadPromise = page.waitForEvent("download");
      await journey.step(page.getByText("Occupancy summary (Excel)"), "tap");
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^occupancy_.*\.xlsx$/);
      expect(journey.count()).toBeLessThanOrEqual(4);
    }

    // J5 covered by onboarding.spec.ts — board is usable
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-chips")).toBeVisible();

    // J6
    {
      const journey = startJourney(page);
      await page.goto("/more");
      await journey.step(page.getByRole("link", { name: "Settings" }), "tap");
      await expect(visibleTestId(page, "share-links-card")).toBeVisible();
      await journey.step(visibleTestId(page, "create-share-link"), "tap");
      await page.getByTestId("share-link-label").fill("M7 demo share");
      await journey.step(visibleTestId(page, "create-share-link-submit"), "tap");
      await expect(page.getByTestId("share-link-url")).toBeVisible();
      const url = await page.getByTestId("share-link-url").inputValue();
      expect(url).toContain("/share/");
      await journey.step(visibleTestId(page, "copy-share-link"), "tap");
      expect(journey.count()).toBeLessThanOrEqual(4);
    }
  });
});
