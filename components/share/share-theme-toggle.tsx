"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";
import { readShareTheme, subscribeShareTheme, writeShareTheme } from "@/lib/client/share-theme";

/** Light/dark switch for the public board only; it never changes the app's own theme. */
export function ShareThemeToggle() {
  const theme = useSyncExternalStore(subscribeShareTheme, readShareTheme, () => "light" as const);
  const dark = theme === "dark";
  return (
    <button
      type="button"
      data-testid="share-theme-toggle"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={dark}
      onClick={() => writeShareTheme(dark ? "light" : "dark")}
      className="border-border bg-card text-muted-foreground hover:text-foreground inline-grid size-11 place-items-center rounded-full border transition-colors"
    >
      {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}
