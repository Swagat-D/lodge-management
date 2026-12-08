import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("staff dashboard desktop", () => {
  test.use({ storageState: AUTH.staff });

  test("staff sees restricted pill and KPIs equal to admin's", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "restricted-pill")).toBeVisible();
    await expect(visibleTestId(page, "restricted-pill")).toContainText(
      "View only · Guest details hidden",
    );
    await expect(visibleTestId(page, "kpi-occupancyPct-value")).toHaveText("13.8%");
    await expect(visibleTestId(page, "kpi-totalRooms-value")).toHaveText("30");
    await expect(visibleTestId(page, "kpi-available-value")).toHaveText("25");
    await expect(visibleTestId(page, "kpi-occupied-value")).toHaveText("3");
    await expect(visibleTestId(page, "kpi-dueOut-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-maintenance-value")).toHaveText("1");
    await expect(visibleTestId(page, "kpi-guestsInHouse-value")).toHaveText("8");
  });

  test("staff room sheet shows no actions", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");

    await visibleTestId(page, "room-card-102").click();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await expect(page.getByTestId("action-check-in")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await visibleTestId(page, "room-card-101").click();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await expect(page.getByTestId("action-check-out")).toHaveCount(0);
    await expect(page.getByTestId("action-add-guest")).toHaveCount(0);
    await expect(page.getByTestId("action-move")).toHaveCount(0);
  });

  test("staff dashboard a11y and screenshot", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "restricted-pill")).toBeVisible();
    await expectNoA11yViolations(page);
    await runUiQa(page);
    await snap(page, "dashboard-staff");
  });
});

test.describe("staff home mobile", () => {
  test.use({ storageState: AUTH.staff });

  test("staff home app has view-only pill, no FAB", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "restricted-pill")).toBeVisible();
    await expect(page.getByTestId("fab-check-in")).toHaveCount(0);
    await runUiQa(page);
    await snap(page, "home-app-staff");
  });
});
