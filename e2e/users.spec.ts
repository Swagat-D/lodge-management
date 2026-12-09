import { expect, test } from "@playwright/test";
import { SEED_PASSWORD } from "@/lib/seed/data";
import { AUTH, loginAs } from "./helpers/login";
import { resetDb } from "./helpers/db";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("users desktop", () => {
  test.use({ storageState: AUTH.superadmin });

  test("super admin creates a staff user who can sign in but cannot open /users", async ({
    page,
    browser,
  }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const email = `e2e.staff+${Date.now()}@lodge.test`;

    await page.goto("/users");
    await page.getByTestId("add-user").click();
    await page.getByLabel("Name").fill("E2E Staff");
    await page.getByLabel("Email").fill(email);
    await page.getByTestId("user-role-select").click();
    await page.getByRole("option", { name: "STAFF" }).click();
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("user-form-submit").click();
    await expect(page.getByText("Created E2E Staff")).toBeVisible();

    const staff = await browser.newContext({
      baseURL: "http://localhost:3100",
      storageState: { cookies: [], origins: [] },
    });
    const staffPage = await staff.newPage();
    await loginAs(staffPage, email, SEED_PASSWORD);
    await staffPage.goto("/users");
    await expect(staffPage.getByText("You don't have access to this page")).toBeVisible();
    await staff.close();
  });
});

test.describe("users admin", () => {
  test.use({ storageState: AUTH.admin });

  test("admin only sees Staff in role select", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/users");
    await page.getByTestId("add-user").click();
    await page.getByTestId("user-role-select").click();
    await expect(page.getByRole("option", { name: "STAFF" })).toBeVisible();
    await expect(page.getByRole("option", { name: "ADMIN" })).toHaveCount(0);
    await expect(page.getByRole("option", { name: "SUPER ADMIN" })).toHaveCount(0);
    await expect(
      page.getByText("Staff can see room availability but not guest details."),
    ).toBeVisible();
  });

  test("Add user after editing someone opens a blank Add form", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/users");
    const actions = page.locator('[data-testid^="user-actions-"]').filter({ visible: true });
    await actions.first().click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await expect(page.getByRole("heading", { name: "Edit user" })).toBeVisible();
    const editedName = await page.getByLabel("Name").inputValue();
    expect(editedName).not.toBe("");
    await page.keyboard.press("Escape");

    await page.getByTestId("add-user").click();
    await expect(page.getByRole("heading", { name: "Add user" })).toBeVisible();
    await expect(page.getByLabel("Name")).toHaveValue("");
    await expect(page.getByLabel("Email")).toBeVisible();
    await page.keyboard.press("Escape");

    // Editing a second user shows that user's details, not the first one's.
    await actions.nth(1).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await expect(page.getByLabel("Name")).not.toHaveValue(editedName);
  });

  test("deactivated user cannot sign in", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const email = `e2e.inactive+${Date.now()}@lodge.test`;

    await page.goto("/users");
    await page.getByTestId("add-user").click();
    await page.getByLabel("Name").fill("Temp Staff");
    await page.getByLabel("Email").fill(email);
    await page.getByTestId("user-role-select").click();
    await page.getByRole("option", { name: "STAFF" }).click();
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("user-form-submit").click();
    await expect(page.getByText("Created Temp Staff")).toBeVisible();

    const row = page.locator("[data-testid^=user-row-]").filter({ hasText: "Temp Staff" });
    await row.getByLabel("Actions for Temp Staff").click();
    await page.getByRole("menuitem", { name: "Deactivate" }).click();
    await page.getByTestId("confirm-deactivate").click();
    await expect(page.getByText("Deactivated Temp Staff")).toBeVisible();

    const guest = await browser.newContext({
      baseURL: "http://localhost:3100",
      storageState: { cookies: [], origins: [] },
    });
    const guestPage = await guest.newPage();
    await guestPage.goto("/login");
    await guestPage.getByLabel("Email").fill(email);
    await guestPage.getByLabel("Password").fill(SEED_PASSWORD);
    await guestPage.getByTestId("login-submit").click();
    await expect(guestPage.getByText("Invalid email or password.")).toBeVisible();
    await guest.close();
  });
});

test.describe("users mobile", () => {
  test.use({ storageState: AUTH.superadmin });

  test("mobile users list uses cards and sticky add button", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/users");
    await expect(page.getByTestId("sticky-action-bar")).toBeVisible();
    await expect(page.locator("table")).toHaveCount(0);
    await page.getByText("Sam Staff").tap();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("sheet-reset-password")).toBeVisible();
  });
});

test.describe("users ui qa", () => {
  test.use({ storageState: AUTH.admin });

  test("users page screenshots", async ({ page }) => {
    await page.goto("/users");
    await expect(page.getByRole("heading", { name: "Users" }).first()).toBeVisible();
    await runUiQa(page);
    await snap(page, "users");
    await page.getByTestId("add-user").click();
    await expect(page.getByRole("heading", { name: "Add user" })).toBeVisible();
    await snap(page, "users-form");
  });
});
