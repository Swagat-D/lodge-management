import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { collectBodies, expectNoPii } from "./helpers/pii";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("reports admin", () => {
  test.use({ storageState: AUTH.admin });

  test("defaults to this month and shows KPIs", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    const kpi = visibleTestId(page, "report-kpi-avgOccupancyPct");
    await expect(kpi).toBeVisible();
    await expect(kpi).toContainText("%");
  });

  test("switching preset updates URL and label", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports");
    await visibleTestId(page, "range-preset-last-month").click();
    await expect(page).toHaveURL(/preset=last-month/);
    await expect(page.getByRole("paragraph").filter({ hasText: "November 2026" })).toBeVisible();
  });

  test("custom range via URL", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const to = new Date();
    const from = new Date(to.getTime() - 89 * 24 * 60 * 60 * 1000);
    const fromStr = from.toISOString().slice(0, 10);
    const toStr = to.toISOString().slice(0, 10);
    await page.goto(`/reports?preset=custom&from=${fromStr}&to=${toStr}`);
    // The occupancy chart was dropped for a plain month-end sheet (product decision, Dec 2026).
    await expect(visibleTestId(page, "report-kpi-roomNights")).toBeVisible();
  });

  test("guest register visible with masked IDs", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports");
    await expect(visibleTestId(page, "guest-register")).toBeVisible();
    const idCell = page
      .locator("[data-testid=guest-register] .font-mono")
      .filter({ visible: true })
      .first();
    await expect(idCell).toBeVisible();
    await expect(idCell).toContainText("****");
  });

  test("guest register search and status filter", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports");
    await visibleTestId(page, "register-filter-in-house").click();
    await expect(page).toHaveURL(/gstatus=in-house/);
    await expect(visibleTestId(page, "guest-register-row-0")).toContainText("In-house");
    const rows = page.locator('[data-testid^="guest-register-row-"]').filter({ visible: true });
    await expect(rows.filter({ hasText: "Checked out" })).toHaveCount(0);

    await visibleTestId(page, "guest-register-search").fill("zzzz-no-such-guest");
    await expect(page).toHaveURL(/q=zzzz-no-such-guest/);
    await expect(visibleTestId(page, "guest-register")).toContainText("No guests match");
  });

  test("clicking a register row opens read-only guest details", async ({ page }) => {
    await page.goto("/reports");
    await visibleTestId(page, "guest-register-row-0").click();
    const details = visibleTestId(page, "guest-details");
    await expect(details).toBeVisible();
    await expect(details).toContainText("Phone");
    await expect(details).toContainText("Checked in");
    await expect(details.getByTestId("guest-details-id")).toContainText("****");
    await expect(details.locator("input, textarea, select")).toHaveCount(0);
  });

  test("rooms tab lists every room", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports");
    await visibleTestId(page, "report-tab-rooms").click();
    await expect(visibleTestId(page, "room-utilisation")).toBeVisible();
    await expect(page.locator('[data-testid^="room-util-"]').first()).toContainText("nights");
  });

  test("a11y and screenshots", async ({ page }) => {
    await page.goto("/reports");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await expectNoA11yViolations(page);
    await runUiQa(page);
    await snap(page, "reports");

    await page.goto("/reports?preset=this-year");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await snap(page, "reports-year");
  });
});

test.describe("reports staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff sees occupancy but no guest register or guest export items", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const getBodies = collectBodies(page);
    await page.goto("/reports");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await expect(page.getByTestId("guest-register")).toHaveCount(0);
    await visibleTestId(page, "export-menu-trigger").click();
    await expect(visibleTestId(page, "export-menu")).toBeVisible();
    await expect(page.getByText("Guest register")).toHaveCount(0);
    const html = await page.content();
    const bodies = await getBodies();
    await expectNoPii(`${html}\n${bodies}`);
  });
});
