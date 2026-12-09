import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { AUTH } from "./helpers/login";

test.beforeAll(async ({ request }) => {
  await resetDb(request);
});

test.describe("exports admin", () => {
  test.use({ storageState: AUTH.admin });

  test("occupancy xlsx downloads and parses", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const response = await page.request.get(
      "/api/export?type=occupancy&format=xlsx&preset=last-30-days",
    );
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    const buf = Buffer.from(await response.body());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as never);
    expect(wb.getWorksheet("Summary")).toBeTruthy();
    const daily = wb.getWorksheet("Daily")!;
    expect(daily.rowCount).toBeGreaterThan(1);
    // header + one row per day in the clipped range
    expect(daily.rowCount - 1).toBeGreaterThanOrEqual(1);
  });

  test("guest register csv contains seeded active guest", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const response = await page.request.get("/api/export?type=guests&format=csv&preset=this-month");
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain("Aarav Sharma");
  });

  test("export menu link triggers a download", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports?preset=last-30-days");
    await page.getByTestId("export-menu-trigger").filter({ visible: true }).click();
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Occupancy summary (Excel)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^occupancy_.*\.xlsx$/);
  });

  test("on-screen totals match export", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/reports?preset=last-30-days");
    const kpi = page.getByTestId("report-kpi-roomNights").filter({ visible: true });
    await expect(kpi).toBeVisible();
    const onScreen = (await kpi.innerText()).replace(/\D+/g, "");

    const response = await page.request.get(
      "/api/export?type=occupancy&format=xlsx&preset=last-30-days",
    );
    expect(response.status()).toBe(200);
    const buf = Buffer.from(await response.body());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as never);
    const summary = wb.getWorksheet("Summary")!;
    let exported = "";
    summary.eachRow((row) => {
      if (String(row.getCell(1).value) === "Room-nights") {
        exported = String(row.getCell(2).value);
      }
    });
    expect(exported).toBe(onScreen);
  });
});

test.describe("exports staff", () => {
  test.use({ storageState: AUTH.staff });

  test("staff can export occupancy but not guests", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const occupancy = await page.request.get(
      "/api/export?type=occupancy&format=csv&preset=this-month",
    );
    expect(occupancy.status()).toBe(200);
    const guests = await page.request.get("/api/export?type=guests&format=csv&preset=this-month");
    expect(guests.status()).toBe(403);
    const stays = await page.request.get("/api/export?type=stays&format=csv&preset=this-month");
    expect(stays.status()).toBe(403);
  });
});

test.describe("exports unauthenticated", () => {
  test("returns 401 without a session", async ({ playwright, baseURL }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    const context = await playwright.request.newContext({
      baseURL,
      storageState: { cookies: [], origins: [] },
    });
    const response = await context.get("/api/export?type=occupancy&format=csv&preset=this-month");
    expect(response.status()).toBe(401);
    await context.dispose();
  });
});
