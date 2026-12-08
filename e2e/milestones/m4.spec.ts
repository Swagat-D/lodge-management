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

test.describe("M4 milestone demo admin", () => {
  test.use({ storageState: AUTH.admin });

  test("desktop KPIs, Occupied filter and search vikram", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-totalRooms-value")).toHaveText("30");
    await expect(visibleTestId(page, "kpi-available-value")).toHaveText("25");
    await expect(visibleTestId(page, "kpi-occupied-value")).toHaveText("3");
    await expect(visibleTestId(page, "kpi-dueOut-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-maintenance-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-occupancyPct-value")).toHaveText("13.8%");
    await expect(visibleTestId(page, "kpi-guestsInHouse-value")).toHaveText("8");

    await visibleTestId(page, "status-filter-OCCUPIED").click();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      3,
    );

    await visibleTestId(page, "status-filter-ALL").click();
    await visibleTestId(page, "dashboard-search").fill("vikram");
    await expect(visibleTestId(page, "room-card-209")).toBeVisible();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      1,
    );
  });

  test("desktop Today checkout room 103 in ≤3 clicks", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "today-panel")).toBeVisible();
    await expect(visibleTestId(page, "today-row-103")).toBeVisible();

    const journey = startJourney(page);
    await journey.step(
      visibleTestId(page, "today-row-103").getByRole("button", { name: "Check out" }),
    );
    await journey.step(visibleTestId(page, "confirm-check-out"));
    expect(journey.count()).toBeLessThanOrEqual(3);
    await expect(visibleTestId(page, "room-card-103")).toHaveAttribute("data-status", "AVAILABLE", {
      timeout: 10_000,
    });
  });

  test("mobile home chips Today tiles and FAB check-in 105 in ≤3 taps", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");
    test.setTimeout(60_000);

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-available")).toBeVisible();
    await expect(visibleTestId(page, "today-panel")).toBeVisible();
    const inView = await page.locator('[data-testid^="room-card-"]').evaluateAll((els) => {
      return els.filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.height > 0 && rect.y + rect.height <= 844;
      }).length;
    });
    expect(inView).toBeGreaterThanOrEqual(6);

    const journey = startJourney(page);
    await journey.step(visibleTestId(page, "fab-check-in"), "tap");
    await journey.step(visibleTestId(page, "pick-room-105"), "tap");
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    expect(journey.count()).toBeLessThanOrEqual(3);
  });
});

test.describe("M4 milestone demo staff", () => {
  test.use({ storageState: AUTH.staff });

  test("mobile staff Today shows counts only, no names", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    await page.goto("/dashboard");
    await expect(visibleTestId(page, "today-panel")).toContainText(/due out today/i);
    await expect(page.getByText("Priya Nair")).toHaveCount(0);
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check out" })).toHaveCount(0);
  });
});
