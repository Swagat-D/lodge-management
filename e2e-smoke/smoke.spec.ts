import { expect, test } from "@playwright/test";

test("health endpoint is ok", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual({ ok: true, db: "up" });
});

test("login page renders", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByTestId("login-submit")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
});

test("optional login reaches dashboard KPIs then logs out", async ({ page }) => {
  const email = process.env.SMOKE_EMAIL;
  const password = process.env.SMOKE_PASSWORD;
  test.skip(!email || !password, "Set SMOKE_EMAIL and SMOKE_PASSWORD to exercise login");

  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password").fill(password!);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(
    page.getByTestId("kpi-strip").or(page.getByTestId("kpi-chips")).filter({ visible: true }),
  ).toBeVisible();

  await page.goto("/more");
  await page.getByTestId("logout-button").click();
  await expect(page).toHaveURL(/\/login/);
});
