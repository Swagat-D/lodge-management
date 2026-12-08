import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("settings admin", () => {
  test.use({ storageState: AUTH.admin });

  test("change timezone to Asia/Dubai and persist", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/settings");
    await page.getByTestId("timezone-combobox").filter({ visible: true }).click();
    await page.getByRole("option", { name: "Asia/Dubai" }).click();
    await page.getByTestId("settings-save").filter({ visible: true }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("timezone-combobox").filter({ visible: true })).toContainText(
      "Asia/Dubai",
    );
  });

  test("settings a11y and screenshots", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByRole("heading", { name: "Settings" }).first()).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "settings");
  });
});

test.describe("settings staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff cannot open settings", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });
});
