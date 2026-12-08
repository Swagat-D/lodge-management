import { expect, test } from "@playwright/test";
import { AUTH, loginAs } from "./helpers/login";
import { SEED_PASSWORD, SEED_USERS } from "@/lib/seed/data";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

test.describe("shell web", () => {
  test.use({ storageState: AUTH.admin });

  test("web mode shows sidebar and topbar, no tab bar", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    await expect(page.getByTestId("topbar")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-bar")).toHaveCount(0);
    await runUiQa(page);
    await snap(page, "shell-web");
  });

  test("dark mode shell", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await snap(page, "shell-web-dark");
  });
});

test.describe("shell tablet", () => {
  test.use({ storageState: AUTH.admin });

  test("tablet shows icon sidebar", async ({ page }, info) => {
    test.skip(info.project.name !== "tablet", "tablet only");
    await page.goto("/dashboard");
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    await snap(page, "shell-tablet");
  });
});

test.describe("shell app admin", () => {
  test.use({ storageState: AUTH.admin });

  test("app mode shows header, tab bar and FAB, no sidebar", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await expect(page.getByTestId("app-header")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-home")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-stays")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-reports")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-more")).toBeVisible();
    await expect(page.getByTestId("fab-check-in")).toBeVisible();
    await expect(page.getByTestId("app-sidebar")).toHaveCount(0);
    await runUiQa(page);
    await snap(page, "shell-app");
  });

  test("More page lists account and log out works", async ({ browser }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    const context = await browser.newContext({ storageState: AUTH.admin });
    const page = await context.newPage();
    await page.goto("/dashboard");
    await page.getByTestId("bottom-tab-more").tap();
    await expect(page.getByText("Asha Admin")).toBeVisible();
    await page.getByTestId("logout-button").tap();
    await expect(page).toHaveURL(/\/login/);
    await context.close();

    // Refresh shared admin storage after logout invalidated the session cookie.
    const restore = await browser.newContext();
    const restorePage = await restore.newPage();
    const admin = SEED_USERS.find((u) => u.role === "ADMIN")!;
    await loginAs(restorePage, admin.email, SEED_PASSWORD);
    await restore.storageState({ path: AUTH.admin });
    await restore.close();
  });
});

test.describe("shell app staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff tab bar has 3 tabs and no FAB", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    await expect(page.getByTestId("bottom-tab-home")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-reports")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-more")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-stays")).toHaveCount(0);
    await expect(page.getByTestId("fab-check-in")).toHaveCount(0);
  });
});
