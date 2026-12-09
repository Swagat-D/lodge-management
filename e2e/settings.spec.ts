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
    // Settings are read on the page and edited in a dialog (product decision, Dec 2026).
    await page.getByTestId("settings-time-tile-change").click();
    await page.getByTestId("timezone-combobox").filter({ visible: true }).click();
    await page.getByRole("option", { name: "Asia/Dubai" }).click();
    await page.getByTestId("settings-save").filter({ visible: true }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("settings-timezone")).toHaveText("Asia/Dubai");
  });

  test("edit lodge details from the lodge card", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await page.getByTestId("settings-edit-details").click();
    await page.getByTestId("settings-lodge-name").fill("Moonlight Lodge");
    await page.getByTestId("settings-phone").fill("+91 90000 11111");
    await page.getByTestId("settings-save").click();
    await expect(page.getByText("Settings saved")).toBeVisible();
    await expect(page.getByTestId("settings-lodge-title")).toHaveText("Moonlight Lodge");
    await expect(page.getByTestId("settings-lodge-card")).toContainText("+91 90000 11111");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("?edit=time opens the day and time dialog", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings?edit=time");
    await expect(page.getByRole("dialog")).toContainText("Day & time");
    await expect(page.getByTestId("settings-checkout-time")).toBeVisible();
  });

  test("lodge time ticks without a reload", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    const tile = page.getByTestId("settings-time-tile");
    const first = await tile.innerText();
    await expect.poll(() => tile.innerText(), { timeout: 4000 }).not.toBe(first);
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
