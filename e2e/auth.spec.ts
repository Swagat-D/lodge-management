import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./helpers/a11y";
import { snap } from "./helpers/snap";
import { SEED_PASSWORD } from "@/lib/seed/data";

test.describe("auth", () => {
  test("unauthenticated user is redirected to login with next param", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("wrong password shows error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@lodge.test");
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByTestId("login-submit").click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Invalid email or password." }),
    ).toBeVisible();
  });

  test("admin can sign in and sign out", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@lodge.test");
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(/\/dashboard/);
    // M3.2 replaced the M1.2 temporary "Signed in as…" dashboard with the room grid
    await expect(page.getByTestId("room-card-101")).toBeVisible();

    if (test.info().project.name === "mobile") {
      await page.getByTestId("bottom-tab-more").tap();
    } else {
      await page.goto("/more");
    }
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("login respects next param", async ({ page }) => {
    await page.goto("/login?next=/dashboard");
    await page.getByLabel("Email").fill("admin@lodge.test");
    await page.getByLabel("Password").fill(SEED_PASSWORD);
    await page.getByTestId("login-submit").click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("login page a11y + screenshot", async ({ page }) => {
    await page.goto("/login");
    await expectNoA11yViolations(page);
    await snap(page, "login");
  });

  test("test-reset endpoint returns 200 in e2e mode", async ({ request }) => {
    const response = await request.post("/api/test-reset");
    expect(response.status()).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
  });
});
