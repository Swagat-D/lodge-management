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
          if (
            el.closest('[role="switch"], [role="checkbox"], [role="radio"], [data-slot="switch"]')
          ) {
            return false;
          }
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") return false;
          if (style.opacity === "0") return false;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return false;
          // Visually-hidden native inputs (e.g. Base UI Switch) are not tap targets.
          if (rect.width <= 1 || rect.height <= 1) return false;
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
    await expect(page.getByTestId("app-header").filter({ visible: true })).toHaveCount(1);
    await expect(page.getByTestId("bottom-tab-bar").filter({ visible: true })).toHaveCount(1);
    await expect(page.getByTestId("app-sidebar").filter({ visible: true })).toHaveCount(0);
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

  const visualOffenders = await page.evaluate(() => {
    const offenders: string[] = [];
    for (const el of document.querySelectorAll("*")) {
      if (!(el instanceof HTMLElement)) continue;
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const bg = style.backgroundImage || "";
      if (bg.includes("gradient")) {
        offenders.push(
          `gradient ${el.tagName.toLowerCase()}.${el.className.toString().slice(0, 80)}`,
        );
      }
      const blur =
        style.backdropFilter ||
        (style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter ||
        "";
      if (blur && blur !== "none") {
        offenders.push(`blur ${el.tagName.toLowerCase()}.${el.className.toString().slice(0, 80)}`);
      }
    }
    return offenders;
  });
  expect(visualOffenders, `gradients/blur forbidden: ${visualOffenders.join("; ")}`).toEqual([]);

  const path = new URL(page.url()).pathname;
  if (path.startsWith("/app") || !path.startsWith("/icons")) {
    const largeDecor = await page.evaluate(() => {
      const bad: string[] = [];
      for (const el of document.querySelectorAll("img[src], a[href]")) {
        const href =
          el instanceof HTMLImageElement
            ? el.currentSrc || el.getAttribute("src") || ""
            : el.getAttribute("href") || "";
        if (!/\.(gif|webp|png)(\?|$)/i.test(href)) continue;
        if (href.includes("/icons/") || href.includes("qr")) continue;
        if (el instanceof HTMLImageElement) {
          if (
            el.naturalWidth > 200 ||
            el.naturalHeight > 200 ||
            el.width > 200 ||
            el.height > 200
          ) {
            bad.push(href);
          }
        }
      }
      return bad;
    });
    expect(largeDecor, `decorative images >200px: ${largeDecor.join(", ")}`).toEqual([]);
  }

  const largeIcons = await page.evaluate(() => {
    const bad: string[] = [];
    for (const svg of document.querySelectorAll("main svg")) {
      if (svg.closest("[data-empty-state]")) continue;
      // Recharts surfaces are charts, not icons (product decision, Dec 2026).
      if (svg.closest("[data-slot='chart']")) continue;
      const style = window.getComputedStyle(svg);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = svg.getBoundingClientRect();
      if (rect.width > 32 || rect.height > 32) {
        bad.push(`${rect.width.toFixed(0)}x${rect.height.toFixed(0)}`);
      }
    }
    return bad;
  });
  expect(largeIcons, `svg icons in main >32px: ${largeIcons.join(", ")}`).toEqual([]);
}
