import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { snap } from "./helpers/snap";

test("home page renders heading", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sunrise Lodge Manager" })).toBeVisible();
  await expectNoA11yViolations(page);
  await snap(page, "home");
});
