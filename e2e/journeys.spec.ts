import { expect, test, type Page } from "@playwright/test";
import { resetDb } from "./helpers/db";
import { startJourney } from "./helpers/journey";
import { AUTH } from "./helpers/login";

function visibleTestId(page: Page, testId: string) {
  return page.locator(`[data-testid="${testId}"]`).filter({ visible: true });
}

test.beforeEach(async ({ request }) => {
  await resetDb(request);
});

test.describe("journeys", () => {
  test.use({ storageState: AUTH.admin });

  test("J1 mobile: FAB to room 105 check-in form in ≤3 taps", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    const journey = startJourney(page);
    await journey.step(visibleTestId(page, "fab-check-in"), "tap");
    await journey.step(visibleTestId(page, "pick-room-105"), "tap");
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    expect(journey.count()).toBeLessThanOrEqual(3);

    const guest = page.getByTestId("guest-row-0");
    await guest.getByLabel("Full name").fill("Walk In");
    await guest.getByLabel("Phone").fill("9876500105");
    await guest.getByLabel("ID number").fill("WI105");
    await visibleTestId(page, "check-in-next").tap();
    await visibleTestId(page, "nights-1").tap();
    await visibleTestId(page, "check-in-next").tap();
    await visibleTestId(page, "check-in-submit").tap();
    await expect(page.getByText(/Checked in 1 guests to room 105/)).toBeVisible();
    await expect(visibleTestId(page, "room-card-105")).toHaveAttribute("data-status", "OCCUPIED");
  });

  test("J1 desktop: available room to check-in in ≤3 clicks", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop only");
    await page.goto("/dashboard");
    const journey = startJourney(page);
    await journey.step(visibleTestId(page, "room-card-105"));
    await journey.step(visibleTestId(page, "action-check-in"));
    await expect(visibleTestId(page, "check-in-dialog")).toBeVisible();
    expect(journey.count()).toBeLessThanOrEqual(3);
  });

  test("J2 mobile: room 203 visible within 1 tap", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "mobile only");
    await page.goto("/dashboard");
    const journey = startJourney(page);
    const card = visibleTestId(page, "room-card-203");
    const box = await card.boundingBox();
    const inView = box !== null && box.y + box.height <= 844 && box.y >= 0;
    if (!inView) {
      await journey.step(visibleTestId(page, "floor-segment-2"), "tap");
    }
    await expect(card).toBeVisible();
    const after = await card.boundingBox();
    expect(after).not.toBeNull();
    expect(after!.y + after!.height).toBeLessThanOrEqual(844);
    expect(journey.count()).toBeLessThanOrEqual(1);
  });

  test("J3 check out room 103 from Today in ≤3 steps", async ({ page }, info) => {
    test.skip(info.project.name === "tablet", "desktop and mobile");
    test.setTimeout(60_000);
    await page.goto("/dashboard");
    const journey = startJourney(page);
    const action = info.project.name === "mobile" ? "tap" : "click";
    if (info.project.name === "mobile") {
      await journey.step(visibleTestId(page, "today-due-out"), action);
    }
    await journey.step(
      visibleTestId(page, "today-row-103").getByRole("button", { name: "Check out" }),
      action,
    );
    await journey.step(visibleTestId(page, "confirm-check-out"), action);
    expect(journey.count()).toBeLessThanOrEqual(3);
    await expect(visibleTestId(page, "room-card-103")).toHaveAttribute("data-status", "AVAILABLE", {
      timeout: 10_000,
    });
  });
});
