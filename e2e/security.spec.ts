import { expect, test } from "@playwright/test";
import { SEED_PASSWORD } from "@/lib/seed/data";
import { resetDb } from "./helpers/db";
import { AUTH, loginAs } from "./helpers/login";
import { SESSION_COOKIE } from "@/lib/auth/cookie";

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("security headers and cookies", () => {
  test.use({ storageState: AUTH.admin });

  test("security headers present on /dashboard and /login", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");

    for (const path of ["/dashboard", "/login"]) {
      const response = await page.goto(path);
      expect(response).toBeTruthy();
      const headers = response!.headers();
      expect(headers["x-frame-options"]?.toLowerCase()).toBe("deny");
      expect(headers["x-content-type-options"]?.toLowerCase()).toBe("nosniff");
      expect(headers["permissions-policy"]).toContain("camera=()");
      if (path === "/login") {
        expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      }
    }
  });

  test("share page sends no-referrer", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/settings");
    await page.getByTestId("create-share-link").filter({ visible: true }).click();
    await page.getByTestId("share-link-label").fill("Security share");
    await page.getByTestId("create-share-link-submit").click();
    const url = await page.getByTestId("share-link-url").inputValue();

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const guestPage = await guest.newPage();
    const response = await guestPage.goto(url);
    expect(response).toBeTruthy();
    expect(response!.headers()["referrer-policy"]).toBe("no-referrer");
    await guest.close();
  });

  test("session cookie flags", async ({ context, page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    const cookies = await context.cookies();
    const session = cookies.find((cookie) => cookie.name === SESSION_COOKIE);
    expect(session).toBeTruthy();
    expect(session!.httpOnly).toBe(true);
    expect(session!.sameSite).toBe("Lax");
  });
});

test.describe("security session lifecycle", () => {
  test.use({ storageState: AUTH.superadmin });

  test("deactivated user's existing session stops working", async ({ page, browser }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);
    const email = `e2e.session+${Date.now()}@lodge.test`;

    await page.goto("/users");
    await page.getByTestId("add-user").click();
    await page.getByLabel("Name").fill("Session Staff");
    await page.getByLabel("Email").fill(email);
    await page.getByTestId("user-role-select").click();
    await page.getByRole("option", { name: "STAFF" }).click();
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("user-form-submit").click();
    await expect(page.getByText("Created Session Staff")).toBeVisible();

    const staff = await browser.newContext({
      baseURL: "http://localhost:3100",
      storageState: { cookies: [], origins: [] },
    });
    const staffPage = await staff.newPage();
    await loginAs(staffPage, email, SEED_PASSWORD);
    await expect(staffPage).toHaveURL(/\/dashboard/);

    const row = page.locator("[data-testid^=user-row-]").filter({ hasText: "Session Staff" });
    await row.getByLabel("Actions for Session Staff").click();
    await page.getByRole("menuitem", { name: "Deactivate" }).click();
    await page.getByTestId("confirm-deactivate").click();
    await expect(page.getByText("Deactivated Session Staff")).toBeVisible();

    await staffPage.goto("/dashboard");
    await expect(staffPage).toHaveURL(/\/login/);
    await staff.close();
  });
});

test.describe("security login rate limit", () => {
  test("login rate limit after 5 failures shows the message", async ({ page, request }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    test.setTimeout(60_000);
    // Dedicated email so we don't lock out seeded admin for later specs.
    const email = `ratelimit+${Date.now()}@lodge.test`;
    await page.goto("/login");
    for (let i = 0; i < 5; i += 1) {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(`wrong-${i}`);
      await page.getByTestId("login-submit").click();
      await expect(
        page.getByRole("alert").filter({ hasText: "Invalid email or password." }),
      ).toBeVisible();
    }
    await page.getByLabel("Password").fill("wrong-final");
    await page.getByTestId("login-submit").click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Too many attempts. Try again in 15 minutes." }),
    ).toBeVisible();
    await resetDb(request);
  });
});
