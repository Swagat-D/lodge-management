import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { startJourney } from "./helpers/journey";
import { AUTH } from "./helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("journeys", () => {
  test.use({ storageState: AUTH.admin });

  test("J1 mobile: FAB to room 105 check-in form in ≤3 taps", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);
    const t0 = Date.now();
    await page.goto("/dashboard");
    const journey = startJourney(page);
    await journey.step(visibleTestId(page, "fab-check-in"), "tap");
    await journey.step(visibleTestId(page, "pick-room-105"), "tap");
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    expect(journey.count()).toBeLessThanOrEqual(3);

    const guest = page.getByTestId("guest-row-0");
    await guest.getByLabel("Full name").fill("Walk In");
    await guest.getByLabel("Phone").fill("9876500105");
    await guest.getByLabel("ID number").fill("WI105");
    await visibleTestId(page, "check-in-next").tap();
    await visibleTestId(page, "nights-1").tap();
    await visibleTestId(page, "check-in-next").tap();
    await visibleTestId(page, "check-in-submit").tap();
    await expect(page.getByText(/Checked in 1 guest to room 105/)).toBeVisible();
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "OCCUPIED");
    expect(Date.now() - t0).toBeLessThan(60_000);
  });

  test("J1 desktop: available room to check-in in ≤3 clicks", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const t0 = Date.now();
    await page.goto("/dashboard");
    const journey = startJourney(page);
    await journey.step(visibleTestId(page, "room-card-105"));
    await journey.step(visibleTestId(page, "action-check-in"));
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    expect(journey.count()).toBeLessThanOrEqual(3);
    expect(Date.now() - t0).toBeLessThan(60_000);
  });

  test("J2 mobile: room 203 visible within 1 tap", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    const journey = startJourney(page);
    const card = visibleTestId(page, "room-card-203");
    const box = await card.boundingBox();
    const inView = box !== null && box.y + box.height <= 844 && box.y >= 0;
    if (!inView) {
      await journey.step(visibleTestId(page, "floor-segment-2"), "tap");
    }
    await expect(card).toBeVisible();
    const after = await card.boundingBox();
    expect(after).not.toBeNull();
    expect(after!.y + after!.height).toBeLessThanOrEqual(844);
    expect(journey.count()).toBeLessThanOrEqual(1);
  });

  test("J2 desktop: room 203 status visible with 0 clicks", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    const journey = startJourney(page);
    await expect(visibleTestId(page, "room-card-203")).toBeVisible();
    expect(journey.count()).toBe(0);
  });

  test("J3 check out room 103 from Today in ≤3 steps", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "desktop and mobile");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    const journey = startJourney(page);
    const action = info.project.name === "mobile" ? "tap" : "click";
    if (info.project.name === "mobile") {
      await journey.step(visibleTestId(page, "today-due-out"), action);
    }
    await journey.step(
      visibleTestId(page, "today-row-103").getByRole("button", { name: "Check out" }),
      action,
    );
    await journey.step(visibleTestId(page, "confirm-check-out"), action);
    expect(journey.count()).toBeLessThanOrEqual(3);
    await expect(visibleTestId(page, "room-card-103")).toHaveAttribute("data-status", "AVAILABLE", {
      timeout: 10_000,
    });
  });

  test("J4 month-end export in ≤4 steps", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "desktop and mobile");
    test.setTimeout(60_000);
    await page.goto(info.project.name === "mobile" ? "/dashboard" : "/reports");
    const journey = startJourney(page);
    const action = info.project.name === "mobile" ? "tap" : "click";

    if (info.project.name === "mobile") {
      await journey.step(visibleTestId(page, "bottom-tab-reports"), action);
    }
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await journey.step(visibleTestId(page, "range-preset-last-month"), action);

    if (info.project.name === "mobile") {
      await journey.step(visibleTestId(page, "export-menu-mobile"), action);
      const downloadPromise = page.waitForEvent("download");
      await journey.step(page.getByText("Occupancy summary (Excel)"), action);
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^occupancy_.*\.xlsx$/);
    } else {
      await journey.step(visibleTestId(page, "export-menu-trigger"), action);
      const downloadPromise = page.waitForEvent("download");
      await journey.step(page.getByRole("menuitem", { name: "Occupancy summary (Excel)" }), action);
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^occupancy_.*\.xlsx$/);
    }
    expect(journey.count()).toBeLessThanOrEqual(4);
  });

  test("J5 first-time setup is covered by onboarding e2e", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only — full flow in onboarding.spec.ts");
    // Full empty→board journey lives in e2e/onboarding.spec.ts ("journey J5: ...").
    // Seeded lodge already has rooms; assert the board is usable.
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-strip")).toBeVisible();
  });

  test("J6 share the board in ≤4 steps", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "desktop and mobile");
    test.setTimeout(60_000);
    const journey = startJourney(page);
    const action = info.project.name === "mobile" ? "tap" : "click";

    if (info.project.name === "mobile") {
      // Start on More; Settings → Create → Create → Copy is the ≤4 path.
      await page.goto("/more");
      await journey.step(page.getByRole("link", { name: "Settings" }), action);
    } else {
      await page.goto("/settings");
    }

    await expect(visibleTestId(page, "share-links-card")).toBeVisible();
    await journey.step(visibleTestId(page, "create-share-link"), action);
    await page.getByTestId("share-link-label").fill("Journey share");
    await journey.step(visibleTestId(page, "create-share-link-submit"), action);
    await expect(page.getByTestId("share-link-url")).toBeVisible();
    const url = await page.getByTestId("share-link-url").inputValue();
    expect(url).toContain("/share/");
    await journey.step(visibleTestId(page, "copy-share-link"), action);
    expect(journey.count()).toBeLessThanOrEqual(4);
  });
});
