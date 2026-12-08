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
  await resetDb(request);
});

test.describe("layout manager desktop mutations", () => {
  test.use({ storageState: AUTH.admin });

  test("add a new floor and bulk-create rooms with preview", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/layout-manager");
    await visibleTestId(page, "add-floor").click();
    const floorDialog = page.getByRole("dialog");
    await floorDialog.getByLabel("Name").fill("Fourth");
    await floorDialog.getByRole("spinbutton", { name: "Level" }).fill("4");
    await page.getByTestId("floor-form-submit").click();
    await expect(page.getByText("Created floor Fourth")).toBeVisible();
    await expect(visibleTestId(page, "floor-card-4")).toBeVisible();

    await visibleTestId(page, "bulk-add-4").click();
    await page.getByTestId("bulk-from").fill("401");
    await page.getByTestId("bulk-to").fill("406");
    await page.getByTestId("bulk-type").click();
    await page.getByRole("option", { name: "Double" }).click();
    await expect(page.getByTestId("bulk-preview")).toContainText("6 rooms");
    await page.getByTestId("bulk-rooms-submit").click();
    await expect(page.getByText("Added 6 rooms to Fourth")).toBeVisible();
    await expect(page.locator("[data-testid^=room-row-40]")).toHaveCount(6);
  });

  test("bulk preview flags existing rooms", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/layout-manager");
    await visibleTestId(page, "bulk-add-1").click();
    await page.getByTestId("bulk-from").fill("109");
    await page.getByTestId("bulk-to").fill("112");
    await expect(page.getByText("Already exists").first()).toBeVisible();
    await expect(page.getByTestId("bulk-rooms-submit")).toBeDisabled();
  });

  test("cannot archive floor with occupied room", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/layout-manager");
    await visibleTestId(page, "floor-actions-1").click();
    await page.getByRole("menuitem", { name: "Archive floor" }).click();
    await page.getByTestId("confirm-archive-floor").click();
    await expect(page.getByText(/Check out all guests/i)).toBeVisible();
  });

  test("toggle maintenance on a room", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    await page.goto("/layout-manager");
    await visibleTestId(page, "room-actions-106").click();
    await page.getByRole("menuitem", { name: "Maintenance" }).click();
    await page.getByTestId("maintenance-note").fill("Plumbing");
    await page.getByTestId("confirm-maintenance").click();
    await expect(page.getByText("Room 106 marked under maintenance")).toBeVisible();
    await expect(visibleTestId(page, "room-status-106")).toContainText("Maintenance");
  });
});

test.describe("layout manager read", () => {
  test.use({ storageState: AUTH.admin });

  test("shows seeded floors and rooms", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "covered on desktop and mobile");
    await page.goto("/layout-manager");
    if (info.project.name === "desktop") {
      await expect(visibleTestId(page, "floor-card-1")).toBeVisible();
      await expect(visibleTestId(page, "floor-card-2")).toBeVisible();
      await expect(visibleTestId(page, "floor-card-3")).toBeVisible();
      const firstFloor = visibleTestId(page, "floor-card-1");
      await expect(firstFloor.locator('[data-testid^="room-row-"]')).toHaveCount(10);
    } else {
      await expect(visibleTestId(page, "floor-chip-1")).toBeVisible();
      await expect(visibleTestId(page, "floor-chip-2")).toBeVisible();
      await expect(visibleTestId(page, "floor-chip-3")).toBeVisible();
      await expect(visibleTestId(page, "floor-mobile-1")).toBeVisible();
    }
  });

  test("layout manager a11y and screenshots", async ({ page }, info) => {
    await page.goto("/layout-manager");
    await expect(page.getByRole("heading", { name: "Lodge layout" }).first()).toBeVisible();
    await runUiQa(page);
    await expectNoA11yViolations(page);
    await snap(page, "layout-manager");

    if (info.project.name === "mobile") {
      const noOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
      expect(noOverflow).toBe(true);
    }

    await visibleTestId(page, "bulk-add-1").click();
    await expect(page.getByRole("heading", { name: "Add multiple rooms" })).toBeVisible();
    await expectNoA11yViolations(page);
    await snap(page, "layout-bulk-dialog");
  });
});

test.describe("layout manager staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff cannot access layout manager", async ({ page }) => {
    await page.goto("/layout-manager");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });
});
