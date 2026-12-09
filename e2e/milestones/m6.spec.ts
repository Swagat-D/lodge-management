import ExcelJS from "exceljs";
import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "../helpers/db";
import { AUTH } from "../helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("M6 milestone demo admin", () => {
  test.use({ storageState: AUTH.admin });

  test("desktop last month export Excel matches on-screen room-nights", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");
    test.setTimeout(60_000);

    await page.goto("/reports");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await visibleTestId(page, "range-preset-last-month").click();
    await expect(page).toHaveURL(/preset=last-month/);
    await expect(page.getByRole("paragraph").filter({ hasText: "November 2026" })).toBeVisible();

    const kpi = visibleTestId(page, "report-kpi-roomNights");
    await expect(kpi).toBeVisible();
    const onScreen = (await kpi.innerText()).replace(/\D+/g, "");

    await visibleTestId(page, "export-menu-trigger").click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Occupancy summary (Excel)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^occupancy_.*\.xlsx$/);

    const path = await download.path();
    expect(path).toBeTruthy();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path!);
    expect(wb.getWorksheet("Summary")).toBeTruthy();
    expect(wb.getWorksheet("Daily")).toBeTruthy();
    expect(wb.getWorksheet("By floor")).toBeTruthy();
    expect(wb.getWorksheet("By room")).toBeTruthy();

    let exported = "";
    wb.getWorksheet("Summary")!.eachRow((row) => {
      if (String(row.getCell(1).value) === "Room-nights") {
        exported = String(row.getCell(2).value);
      }
    });
    expect(exported).toBe(onScreen);
  });

  test("mobile this year chip and export icon", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "Mobile-only demo step");

    await page.goto("/reports");
    await expect(visibleTestId(page, "reports-page")).toBeVisible();
    await visibleTestId(page, "range-preset-this-year").tap();
    await expect(page).toHaveURL(/preset=this-year/);
    // The occupancy chart was dropped for a plain month-end sheet (product decision, Dec 2026).
    await expect(visibleTestId(page, "report-kpi-roomNights")).toBeVisible();

    await visibleTestId(page, "export-menu-mobile").tap();
    await expect(visibleTestId(page, "export-menu")).toBeVisible();
    await expect(page.getByText("Occupancy summary (Excel)")).toBeVisible();
  });
});

test.describe("M6 milestone demo staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff can export occupancy but guest export is 403", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "Desktop-only demo step");

    const occupancy = await page.request.get(
      "/api/export?type=occupancy&format=xlsx&preset=last-month",
    );
    expect(occupancy.status()).toBe(200);

    const guests = await page.request.get("/api/export?type=guests&format=xlsx&preset=last-month");
    expect(guests.status()).toBe(403);
  });
});
