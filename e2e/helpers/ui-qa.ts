import { expect, test, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./a11y";

type RunUiQaOptions = {
  shell?: boolean;
};

export async function runUiQa(page: Page, opts: RunUiQaOptions = {}) {
  const shell = opts.shell ?? true;
  const project = test.info().project.name;
  const isMobile = project === "mobile";
  const isDesktop = project === "desktop";

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth + 1,
  );
  expect(overflow, "page must not overflow horizontally").toBe(true);

  if (isMobile) {
    const tooSmall = await page.evaluate(() => {
      const nodes = [
        ...document.querySelectorAll("button, a[href], [role=button], input, select"),
      ] as HTMLElement[];
      return nodes
        .filter((el) => {
          if (el.hasAttribute("data-qa-inline")) return false;
          const role = el.getAttribute("role");
          if (role === "checkbox" || role === "radio" || role === "switch") return false;
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") return false;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return false;
          return rect.width < 40 || rect.height < 40;
        })
        .map((el) => {
          const rect = el.getBoundingClientRect();
          return `${el.tagName.toLowerCase()}#${el.id || el.getAttribute("data-testid") || ""} ${Math.round(rect.width)}x${Math.round(rect.height)}`;
        });
    });
    expect(tooSmall, `tap targets too small: ${tooSmall.join(", ")}`).toEqual([]);
  }

  if (shell && isMobile) {
    await expect(page.getByTestId("app-header")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-bar")).toBeVisible();
    await expect(page.getByTestId("app-sidebar")).toHaveCount(0);
  }

  if (shell && isDesktop) {
    await expect(page.getByTestId("app-sidebar")).toBeVisible();
    await expect(page.getByTestId("bottom-tab-bar")).toHaveCount(0);
  }

  if (isMobile) {
    const smallFonts = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll("input, select, textarea")] as HTMLElement[];
      return nodes
        .filter((el) => {
          const style = window.getComputedStyle(el);
          if (style.display === "none") return false;
          return parseFloat(style.fontSize) < 16;
        })
        .map((el) => el.tagName.toLowerCase());
    });
    expect(smallFonts, "inputs must be ≥16px on mobile").toEqual([]);
  }

  const primaryCount = await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("[data-primary-action]")] as HTMLElement[];
    return nodes.filter((el) => {
      if (el.closest('[role="dialog"], [data-slot="drawer-content"]')) return false;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }).length;
  });
  expect(primaryCount, "at most one visible data-primary-action").toBeLessThanOrEqual(1);

  await expectNoA11yViolations(page);
}
