import { expect, test, type Page } from "@playwright/test";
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

test.describe("mobile sweep admin", () => {
  test.use({ storageState: AUTH.admin });

  test("home stays reports more settings layout users offline overlays", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(240_000);

    const screens: { name: string; path: string; ready: string; shell?: boolean }[] = [
      { name: "m-home", path: "/dashboard", ready: "kpi-chips" },
      { name: "m-stays", path: "/stays", ready: "stays-page" },
      { name: "m-reports", path: "/reports", ready: "reports-page" },
      { name: "m-more", path: "/more", ready: "app-header" },
      { name: "m-settings", path: "/settings", ready: "settings-lodge-card" },
      { name: "m-layout", path: "/layout-manager", ready: "add-floor" },
      { name: "m-users", path: "/users", ready: "users-search" },
      { name: "m-offline", path: "/offline", ready: "offline-page", shell: false },
    ];

    for (const screen of screens) {
      await page.goto(screen.path);
      await expect(visibleTestId(page, screen.ready)).toBeVisible({ timeout: 15_000 });
      await runUiQa(page, { shell: screen.shell ?? true });
      await snap(page, screen.name);
    }

    // Room detail (child page with back)
    await page.goto("/dashboard");
    const roomId = await visibleTestId(page, "room-card-101").getAttribute("data-room-id");
    expect(roomId).toBeTruthy();
    await page.goto(`/rooms/${roomId}`);
    await expect(page.getByText(/Room 101/i).first()).toBeVisible();
    await runUiQa(page);
    await snap(page, "m-room-detail");

    // Overlays from home
    await page.goto("/dashboard");
    await visibleTestId(page, "room-card-101").tap();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await runUiQa(page);
    await snap(page, "m-room-sheet");
    await page.keyboard.press("Escape");

    await visibleTestId(page, "room-card-105").tap();
    await expect(visibleTestId(page, "room-sheet")).toBeVisible();
    await visibleTestId(page, "action-check-in").tap();
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    await snap(page, "m-check-in-step1");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");

    await visibleTestId(page, "fab-check-in").tap();
    await expect(visibleTestId(page, "pick-room-sheet")).toBeVisible();
    await snap(page, "m-pick-room");
    await page.keyboard.press("Escape");

    // Create share link sheet + public board
    await page.goto("/settings");
    await visibleTestId(page, "create-share-link").tap();
    await page.getByTestId("share-link-label").fill("Sweep board");
    await visibleTestId(page, "create-share-link-submit").tap();
    await expect(page.getByTestId("share-link-url")).toBeVisible();
    await snap(page, "m-create-share");
    const shareUrl = await page.getByTestId("share-link-url").inputValue();
    await page.goto(shareUrl);
    await expect(visibleTestId(page, "share-board")).toBeVisible();
    await runUiQa(page, { shell: false });
    await snap(page, "m-share-board");
  });
});

test.describe("mobile sweep staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff home", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await expect(visibleTestId(page, "restricted-pill")).toBeVisible();
    await runUiQa(page);
    await snap(page, "m-home-staff");
  });
});
