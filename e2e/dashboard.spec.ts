import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

function webOnly(info: { project: { name: string } }) {
  test.skip(info.project.name === "mobile", "web layout; app mode is dashboard-app.spec");
}

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("dashboard admin", () => {
  test.use({ storageState: AUTH.admin });

  test("KPIs show seeded values", async ({ page }, info) => {
    webOnly(info);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-totalRooms-value")).toHaveText("30");
    await expect(visibleTestId(page, "kpi-available-value")).toHaveText("25");
    await expect(visibleTestId(page, "kpi-occupied-value")).toHaveText("3");
    await expect(visibleTestId(page, "kpi-dueOut-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-maintenance-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-guestsInHouse-value")).toHaveText("8");
    await expect(visibleTestId(page, "kpi-occupancyPct-value")).toHaveText("13.8%");
  });

  test("room cards carry correct status", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "room-card-101")).toHaveAttribute("data-status", "OCCUPIED");
    await expect(visibleTestId(page, "room-card-103")).toHaveAttribute("data-status", "DUE_OUT");
    await expect(visibleTestId(page, "room-card-304")).toHaveAttribute(
      "data-status",
      "MAINTENANCE",
    );
    await expect(visibleTestId(page, "room-card-102")).toHaveAttribute("data-status", "AVAILABLE");
  });

  test("status chip filters rooms", async ({ page }, info) => {
    webOnly(info);
    await page.goto("/dashboard");
    await visibleTestId(page, "status-filter-OCCUPIED").click();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      3,
    );
    await visibleTestId(page, "status-filter-ALL").click();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      30,
    );
  });

  test("search by guest name finds room 209", async ({ page }, info) => {
    webOnly(info);
    await page.goto("/dashboard");
    await visibleTestId(page, "dashboard-search").fill("vikram");
    await expect(visibleTestId(page, "room-card-209")).toBeVisible();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      1,
    );
  });

  test("filters persist in URL after reload", async ({ page }, info) => {
    webOnly(info);
    await page.goto("/dashboard");
    await visibleTestId(page, "status-filter-OCCUPIED").click();
    await visibleTestId(page, "dashboard-search").fill("vikram");
    await expect(page).toHaveURL(/status=OCCUPIED/);
    await expect(page).toHaveURL(/q=vikram/);
    await page.reload();
    await expect(page).toHaveURL(/status=OCCUPIED/);
    await expect(page).toHaveURL(/q=vikram/);
    await expect(visibleTestId(page, "dashboard-search")).toHaveValue("vikram");
    await expect(visibleTestId(page, "room-card-209")).toBeVisible();
  });

  test("list view toggle", async ({ page }, info) => {
    webOnly(info);
    await page.goto("/dashboard");
    await visibleTestId(page, "view-list").click();
    await expect(visibleTestId(page, "room-list-view")).toBeVisible();
    await expect(visibleTestId(page, "room-card-101")).toBeVisible();
  });

  test("clicking a card opens the room sheet with guest names", async ({ page }) => {
    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").click();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await expect(page.getByText("Aarav Sharma")).toBeVisible();
  });

  test("⌘K finds room 203 and navigates", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await visibleTestId(page, "command-palette-trigger").click();
    await expect(visibleTestId(page, "command-palette")).toBeVisible();
    await visibleTestId(page, "command-palette-input").fill("203");
    await expect(visibleTestId(page, "command-room-203")).toBeVisible();
    await visibleTestId(page, "command-room-203").click();
    await expect(page).toHaveURL(/q=203/);
    await expect(visibleTestId(page, "room-card-203")).toBeVisible();
  });

  test("no horizontal overflow on mobile", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-available")).toBeVisible();
    await runUiQa(page);
  });

  test("a11y and screenshots", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop web layout; app snaps are home-app");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-totalRooms")).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "dashboard");

    await visibleTestId(page, "status-filter-OCCUPIED").click();
    await expect(page.locator('[data-testid^="room-card-"]').filter({ visible: true })).toHaveCount(
      3,
    );
    await snap(page, "dashboard-filtered");
  });
});
