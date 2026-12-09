import { describe, expect, it } from "vitest";
import { stickyBottomOffset } from "@/components/shell/nav-config";

describe("stickyBottomOffset", () => {
  it("returns 0 when the visual viewport fills the window", () => {
    expect(stickyBottomOffset(800, 800, 0)).toBe(0);
  });

  it("returns the keyboard overlap height", () => {
    expect(stickyBottomOffset(800, 500, 0)).toBe(300);
  });

  it("accounts for visualViewport offsetTop", () => {
    expect(stickyBottomOffset(800, 500, 40)).toBe(260);
  });

  it("never returns negative", () => {
    expect(stickyBottomOffset(500, 800, 0)).toBe(0);
  });
});
