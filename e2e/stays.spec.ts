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

test.describe("stays admin", () => {
  test.use({ storageState: AUTH.admin });

  test("active tab lists 4 seeded stays", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays");
    await expect(page.getByTestId("stays-page")).toHaveCount(1);
    await expect(visibleTestId(page, "stays-page")).toBeVisible();
    await expect(visibleTestId(page, "stays-tab-active")).toBeVisible();
    await expect(page.locator('[data-testid^="stay-row-"]').filter({ visible: true })).toHaveCount(
      4,
    );
  });

  test("search 'nair' finds room 103", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays");
    await visibleTestId(page, "stays-search").fill("nair");
    await expect(page.getByTestId("stay-room-link-103")).toBeVisible();
    await expect(page.getByTestId("stays-table").getByText("Priya Nair")).toBeVisible();
  });

  test("past tab paginates 40 stays in pages of 25", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays?tab=past");
    await expect(page.getByTestId("stays-tab-past")).toHaveCount(1);
    await expect(visibleTestId(page, "stays-tab-past")).toBeVisible();
    await expect(page.locator('[data-testid^="stay-row-"]').filter({ visible: true })).toHaveCount(
      25,
    );
    await expect(page.getByText("Showing 1–25 of 40")).toBeVisible();
    await visibleTestId(page, "stays-next").click();
    await expect(page.getByText("Showing 26–40 of 40")).toBeVisible();
    await expect(page.locator('[data-testid^="stay-row-"]').filter({ visible: true })).toHaveCount(
      15,
    );
  });

  test("URL keeps filters after reload", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays?tab=past&q=Past%20Guest%201&pageSize=10");
    await expect(visibleTestId(page, "stays-search")).toHaveValue("Past Guest 1");
    await page.reload();
    await expect(page).toHaveURL(/tab=past/);
    await expect(page).toHaveURL(/q=Past/);
    await expect(visibleTestId(page, "stays-search")).toHaveValue("Past Guest 1");
  });

  test("date filter can be cleared back to all time", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays?tab=past&from=2026-12-01&to=2026-12-09");
    await expect(page.getByTestId("stays-clear-dates")).toBeVisible();
    await page.getByTestId("stays-clear-dates").click();
    await expect(page).not.toHaveURL(/from=|to=/);
    await expect(page.getByText("Showing 1–25 of 40")).toBeVisible();
  });

  test("clicking a stay row opens the room", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays");
    await page
      .locator('[data-testid^="stay-row-"]')
      .first()
      .getByText(/^Night \d+ of \d+$/)
      .click();
    await expect(page.getByTestId("room-detail")).toBeVisible();
  });

  test("phone filter sheet Clear removes date filters", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/stays?tab=past&from=2026-12-01");
    await visibleTestId(page, "stays-filters-chip").tap();
    await page.getByRole("button", { name: "Clear" }).tap();
    await expect(page).not.toHaveURL(/from=/);
  });

  test("room detail shows history timeline", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays?tab=past");
    await page.locator('[data-testid^="stay-room-link-"]').first().click();
    await expect(page.getByTestId("room-detail")).toBeVisible();
    await expect(page.getByTestId("stay-timeline")).toBeVisible();
    await expect(page.locator('[data-testid^="timeline-item-"]')).not.toHaveCount(0);
  });

  test("stays and room detail a11y plus screenshots", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "covered on desktop and mobile");
    test.setTimeout(60_000);
    await page.goto("/stays");
    await expect(page.getByTestId("stays-page")).toHaveCount(1);
    await expect(visibleTestId(page, "stays-page")).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "stays");

    await page.goto("/stays?tab=past");
    if (info.project.name === "mobile") {
      await page.locator('[data-testid^="stay-card-"]').filter({ visible: true }).first().tap();
    } else {
      await page.locator('[data-testid^="stay-room-link-"]').first().click();
    }
    await expect(page.getByTestId("room-detail")).toBeVisible();
    await expectNoA11yViolations(page);
    await snap(page, "room-detail");
  });
});

test.describe("stays staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff cannot open /stays", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/stays");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });

  test("staff room page shows no history or names", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    const card = page.locator('[data-testid="room-card-101"]').filter({ visible: true });
    await card.click();
    await expect(page.getByTestId("room-sheet")).toBeVisible();
    const historyHref = await page.locator('a[href^="/rooms/"]').first().getAttribute("href");
    expect(historyHref).toBeTruthy();
    await page.goto(historyHref!);
    await expect(page.getByTestId("room-detail")).toBeVisible();
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByTestId("stay-timeline")).toHaveCount(0);
    await expect(page.getByText("Occupancy history is visible to admins.")).toBeVisible();
  });
});
