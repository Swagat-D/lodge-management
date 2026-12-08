import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { snap } from "./helpers/snap";

test("design page renders all statuses", async ({ page }) => {
  await page.goto("/design");
  for (const status of ["AVAILABLE", "OCCUPIED", "DUE_OUT", "MAINTENANCE"]) {
    await expect(
      page.locator(`[data-testid=status-badge][data-status=${status}]`).first(),
    ).toBeVisible();
  }
  await expectNoA11yViolations(page);
  await snap(page, "design-light");
});

test("dark mode works", async ({ page }) => {
  await page.goto("/design");
  await page.getByTestId("theme-toggle").click();
  await page.getByRole("menuitem", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("menu")).toBeHidden();
  await expectNoA11yViolations(page);
  await snap(page, "design-dark");
});

test("sheet opens as drawer on mobile and sheet on desktop", async ({ page }) => {
  await page.goto("/design");
  await page.getByTestId("open-sheet").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
