"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Switch } from "@/components/ui/switch";

function subscribe() {
  return () => {};
}

export function MoreThemeControl() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <div className="border-border bg-card flex min-h-16 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3">
      <p className="text-sm font-medium">Dark mode</p>
      <Switch
        data-testid="theme-switch"
        checked={isDark}
        disabled={!mounted}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
        aria-label="Dark mode"
      />
    </div>
  );
}
