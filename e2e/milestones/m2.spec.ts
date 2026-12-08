import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { AUTH } from "../helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request, { empty: true });
});

test.describe("M2 milestone demo", () => {
  test.use({ storageState: AUTH.admin });

  test("empty lodge → Moonlight Lodge, First floor, rooms 101–110, then maintenance", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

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
    await page.getByTestId("bulk-to").fill("110");
    await expect(page.getByTestId("bulk-preview")).toContainText("10 rooms");
    await page.getByTestId("bulk-rooms-submit").click();
    await expect(page.getByText("Added 10 rooms to First")).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByTestId("setup-checklist")).toBeVisible();
    // Seed includes STAFF, so profile+rooms completes 3 of 4 (not 2 as the demo script text assumed).
    await expect(page.getByText("3 of 4 done")).toBeVisible();
    await expect(
      page.getByTestId("setup-step-profile").getByRole("link", { name: "Edit profile" }),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("setup-step-rooms").getByRole("link", { name: "Add rooms" }),
    ).toHaveCount(0);
    await expect(page.getByTestId("app-sidebar")).toContainText("Moonlight Lodge");

    await page.goto("/layout-manager");
    await visibleTestId(page, "room-actions-105").click();
    await page.getByRole("menuitem", { name: "Maintenance" }).click();
    await page.getByTestId("maintenance-note").fill("Plumbing");
    await page.getByTestId("confirm-maintenance").click();
    await expect(page.getByText("Room 105 marked under maintenance")).toBeVisible();
    await expect(visibleTestId(page, "room-status-105")).toContainText("Maintenance");
  });

  test("mobile bulk add on Second floor uses full-height sheet", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    await page.goto("/layout-manager");
    await visibleTestId(page, "add-floor").tap();
    const floorSheet = page.getByRole("dialog", { name: "Add floor" });
    await expect(floorSheet).toBeVisible();
    await expect(floorSheet).toHaveAttribute("data-slot", "drawer-popup");
    await floorSheet.getByLabel("Name").fill("Second");
    await floorSheet.getByRole("spinbutton", { name: "Level" }).fill("2");
    await page.getByTestId("floor-form-submit").tap();
    await expect(page.getByText("Created floor Second")).toBeVisible();
    await expect(floorSheet).toBeHidden();

    await visibleTestId(page, "bulk-add-2").tap();
    const bulkSheet = page.getByRole("dialog", { name: "Add multiple rooms" });
    await expect(bulkSheet).toBeVisible();
    await expect(bulkSheet).toHaveAttribute("data-slot", "drawer-popup");
    await page.getByTestId("bulk-from").fill("201");
    await page.getByTestId("bulk-to").fill("210");
    await expect(page.getByTestId("bulk-preview")).toContainText("10 rooms");
    await page.getByTestId("bulk-rooms-submit").tap();
    await expect(page.getByText("Added 10 rooms to Second")).toBeVisible();
    await expect(
      visibleTestId(page, "floor-mobile-2").locator('[data-testid^="room-row-"]'),
    ).toHaveCount(10);
  });
});
