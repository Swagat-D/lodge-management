import type { Locator, Page } from "@playwright/test";

type JourneyAction = "click" | "tap" | "fill";

export function startJourney(page: Page) {
  void page;
  let steps = 0;

  return {
    async step(locator: Locator, action: JourneyAction = "click", value?: string) {
      if (action === "fill") {
        await locator.fill(value ?? "");
      } else if (action === "tap") {
        await locator.tap();
      } else {
        await locator.click();
      }
      steps += 1;
    },
    count() {
      return steps;
    },
  };
}
