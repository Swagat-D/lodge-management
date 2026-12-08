import { expect, test } from "@playwright/test";
import { AUTH } from "./helpers/login";
import { runUiQa } from "./helpers/ui-qa";
import { snap } from "./helpers/snap";

function relativeLuminance(color: string): number | null {
  const lab = color.match(/lab\(\s*([0-9.]+)/i);
  if (lab) return Number(lab[1]) / 100;

  const oklch = color.match(/oklch\(\s*([0-9.]+)/i);
  if (oklch) return Number(oklch[1]);

  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return null;
  const r = Number(match[1]) / 255;
  const g = Number(match[2]) / 255;
  const b = Number(match[3]) / 255;
  const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

test("no gradients or blur on login, dashboard, more, design", async ({ page, browser }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await runUiQa(page, { shell: false });
  await snap(page, "reset-login");

  await page.goto("/design");
  await expect(page.getByRole("heading", { name: "Design system" })).toBeVisible();
  await runUiQa(page, { shell: false });
  await snap(page, "reset-design");

  const admin = await browser.newContext({ storageState: AUTH.admin });
  const adminPage = await admin.newPage();
  await adminPage.goto("/dashboard");
  await expect(adminPage).toHaveURL(/\/dashboard/);
  await expect(adminPage.getByRole("heading", { name: /Dashboard|Home/ }).first()).toBeVisible();
  await runUiQa(adminPage);
  await snap(adminPage, "reset-dashboard");

  await adminPage.goto("/more");
  await expect(adminPage).toHaveURL(/\/more/);
  await expect(adminPage.getByText("Dark mode")).toBeVisible();
  await runUiQa(adminPage);
  await snap(adminPage, "reset-more");
  await admin.close();
});

test.describe("visual reset authenticated", () => {
  test.use({ storageState: AUTH.admin });

  test("defaults to light", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("toggle flips theme and persists", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("More page dark mode switch works", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/more");
    await expect(page).toHaveURL(/\/more/);
    await expect(page.getByTestId("theme-switch")).toBeVisible();
    await page.getByTestId("theme-switch").click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("dark mode is neutral", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const chroma = await page.evaluate(() => {
      const rgb = getComputedStyle(document.body).backgroundColor;
      const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return 1;
      const r = Number(match[1]);
      const g = Number(match[2]);
      const b = Number(match[3]);
      return Math.max(r, g, b) - Math.min(r, g, b);
    });
    expect(chroma, `body bg not neutral: ${bodyBg}`).toBeLessThan(12);
    await runUiQa(page);
    await snap(page, "reset-dashboard-dark");
  });
});

test("primary button is near-black in light mode", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "desktop only");
  await page.goto("/login");
  const bg = await page
    .getByTestId("login-submit")
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const y = relativeLuminance(bg);
  expect(y, `login submit bg too light: ${bg}`).not.toBeNull();
  expect(y!, `login submit lightness ${y} for ${bg}`).toBeLessThan(0.3);
});
