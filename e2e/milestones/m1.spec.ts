import { expect, test } from "@playwright/test";
import { SEED_PASSWORD, SEED_USERS } from "@/lib/seed/data";
import { resetDb } from "../helpers/db";
import { loginAs } from "../helpers/login";

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("M1 milestone demo", () => {
  test("signed-out redirect and super admin sidebar groups", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);

    const superadmin = SEED_USERS.find((u) => u.role === "SUPER_ADMIN")!;
    await loginAs(page, superadmin.email, SEED_PASSWORD);

    const sidebar = page.getByTestId("app-sidebar");
    await expect(sidebar).toBeVisible();
    // Main pages are listed without group headings; Setup keeps its label (product decision, Dec 2026).
    await expect(sidebar.getByTestId("nav-dashboard")).toBeVisible();
    await expect(sidebar.getByText("Setup")).toBeVisible();
  });

  test("create staff user; staff has no Users link and /users is forbidden", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    const superadmin = SEED_USERS.find((u) => u.role === "SUPER_ADMIN")!;
    await loginAs(page, superadmin.email, SEED_PASSWORD);

    const email = `m1.staff+${Date.now()}@lodge.test`;
    await page.goto("/users");
    await page.getByTestId("add-user").click();
    await page.getByLabel("Name").fill("M1 Staff");
    await page.getByLabel("Email").fill(email);
    await page.getByTestId("user-role-select").click();
    await page.getByRole("option", { name: "STAFF" }).click();
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("user-form-submit").click();
    await expect(page.getByText("Created M1 Staff")).toBeVisible();

    await page.goto("/more");
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);

    await loginAs(page, email, SEED_PASSWORD);
    await expect(page.getByTestId("nav-users")).toHaveCount(0);

    await page.goto("/users");
    await expect(page.getByText("You don't have access to this page")).toBeVisible();
  });

  test("admin mobile tab bar and log out", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    const admin = SEED_USERS.find((u) => u.role === "ADMIN")!;
    await loginAs(page, admin.email, SEED_PASSWORD);

    await expect(page.getByTestId("bottom-tab-home")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-stays")).toBeVisible();
    await expect(page.getByTestId("fab-check-in")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-reports")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-more")).toBeVisible();

    await page.getByTestId("bottom-tab-more").tap();
    await page.getByTestId("logout-button").tap();
    await expect(page).toHaveURL(/\/login/);
  });

  test("staff mobile tab bar has no FAB", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    const staff = SEED_USERS.find((u) => u.role === "STAFF")!;
    await loginAs(page, staff.email, SEED_PASSWORD);

    await expect(page.getByTestId("bottom-tab-home")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-reports")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-more")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-stays")).toHaveCount(0);
    await expect(page.getByTestId("fab-check-in")).toHaveCount(0);
  });
});
