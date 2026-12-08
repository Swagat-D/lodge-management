import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "../helpers/a11y";

test.describe("M0 milestone demo", () => {
  test("design page shows all status badges and room cards on desktop", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/design");

    for (const status of ["AVAILABLE", "OCCUPIED", "DUE_OUT", "MAINTENANCE"]) {
      await expect(
        page.locator(`[data-testid=status-badge][data-status=${status}]`).first(),
      ).toBeVisible();
      await expect(
        page.locator(`[data-testid^=room-card-][data-status=${status}]`).first(),
      ).toBeVisible();
    }
  });

  test("dark mode applies and has no axe violations", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/design");
    await page.getByTestId("theme-toggle").click();
    await page.getByRole("menuitem", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("menu")).toBeHidden();
    await expectNoA11yViolations(page);
  });

  test("sheet opens as a bottom drawer on mobile", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    await page.goto("/design");
    await page.getByTestId("open-sheet").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("[data-slot=drawer-popup]")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Room 103" })).toBeVisible();
  });
});
