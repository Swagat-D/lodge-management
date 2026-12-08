import { expect, type Page } from "@playwright/test";

export const AUTH = {
  superadmin: "e2e/.auth/superadmin.json",
  admin: "e2e/.auth/admin.json",
  staff: "e2e/.auth/staff.json",
} as const;

export async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByTestId("login-submit").click();
  await expect(page).toHaveURL(/\/dashboard/);
}
