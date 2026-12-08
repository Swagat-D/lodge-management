import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request, { empty: true });
});

test.describe("onboarding desktop", () => {
  test.use({ storageState: AUTH.admin });

  test("journey J5: empty lodge to usable board", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/dashboard");
    await expect(page.getByTestId("setup-checklist")).toBeVisible();
    await expect(page.getByText("Let's set up your lodge")).toBeVisible();

    await page
      .getByTestId("setup-step-profile")
      .getByRole("link", { name: "Edit profile" })
      .click();
    await expect(page).toHaveURL(/\/settings/);
    await page.getByTestId("settings-lodge-name").fill("Moonlight Lodge");
    await page.getByTestId("settings-save").filter({ visible: true }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();

    await page.goto("/layout-manager");
    await visibleTestId(page, "add-floor").click();
    const floorDialog = page.getByRole("dialog");
    await floorDialog.getByLabel("Name").fill("First");
    await floorDialog.getByRole("spinbutton", { name: "Level" }).fill("1");
    await page.getByTestId("floor-form-submit").click();
    await expect(page.getByText("Created floor First")).toBeVisible();

    await visibleTestId(page, "bulk-add-1").click();
    await page.getByTestId("bulk-from").fill("101");
    await page.getByTestId("bulk-to").fill("105");
    await expect(page.getByTestId("bulk-preview")).toContainText("5 rooms");
    await page.getByTestId("bulk-rooms-submit").click();
    await expect(page.getByText("Added 5 rooms to First")).toBeVisible();

    // Once rooms exist the setup guide gives way to the live board (product decision, Dec 2026).
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "room-card-101")).toBeVisible();
    await expect(visibleTestId(page, "room-card-105")).toBeVisible();
    await expect(page.getByTestId("setup-checklist")).toHaveCount(0);
    await expect(page.getByTestId("app-sidebar")).toContainText("Moonlight Lodge");
  });
});

test.describe("onboarding mobile", () => {
  test.use({ storageState: AUTH.admin });

  test("checklist renders as app content", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");

    await page.goto("/dashboard");
    await expect(page.getByTestId("setup-checklist")).toBeVisible();
    await expect(page.getByText("Let's set up your lodge")).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "onboarding-empty");
  });
});
