import { test, type Page } from "@playwright/test";

export async function snap(page: Page, name: string) {
  const testInfo = test.info();
  await page.screenshot({
    path: `e2e/__screenshots__/${testInfo.project.name}/${name}.png`,
    fullPage: true,
  });
}
