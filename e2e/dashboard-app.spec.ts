import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { snap } from "./helpers/snap";
import { runUiQa } from "./helpers/ui-qa";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("dashboard app", () => {
  test.use({ storageState: AUTH.admin });

  test("first screen shows chips, today strip and ≥6 tiles without scrolling", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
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
  });

  test("floor segmented filters tiles", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await visibleTestId(page, "floor-segment-2").tap();
    await expect(page).toHaveURL(/floor=/);
    await expect(page.getByTestId("room-card-101")).toHaveCount(0);
    await expect(visibleTestId(page, "room-card-203")).toBeVisible();
    const ids = await page.locator('[data-testid^="room-card-"]').evaluateAll((els) =>
      els
        .filter((el) => {
          const style = window.getComputedStyle(el);
          return style.display !== "none" && style.visibility !== "hidden";
        })
        .map((el) => el.getAttribute("data-testid") ?? ""),
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(id).toMatch(/^room-card-2/);
  });

  test("tapping a tile opens bottom sheet room details", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").tap();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await expect(page.getByText("Aarav Sharma")).toBeVisible();
  });

  test("home app screenshots", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "kpi-available")).toBeVisible();
    await runUiQa(page);
    await snap(page, "home-app");
    await visibleTestId(page, "fab-check-in").tap();
    await expect(visibleTestId(page, "pick-room-sheet")).toBeVisible();
    await snap(page, "pick-room-sheet");
  });
});

test.describe("dashboard app staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff sees counts line, no names", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "today-panel")).toContainText(/due out today/i);
    await expect(page.getByText("Priya Nair")).toHaveCount(0);
    await expect(page.getByText("Aarav Sharma")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Check out" })).toHaveCount(0);
  });
});
