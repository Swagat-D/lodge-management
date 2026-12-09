"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveOverlay } from "@/components/shell/responsive-overlay";
import type { RangePreset } from "@/lib/reports/ranges";
import { cn } from "@/lib/utils";

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "this-year", label: "This year" },
  { value: "last-year", label: "Last year" },
  { value: "custom", label: "Custom" },
];

type RangePickerProps = {
  preset: RangePreset;
  from: string;
  to: string;
};

function buildHref(
  pathname: string,
  next: { preset: RangePreset; from?: string; to?: string },
): string {
  const params = new URLSearchParams();
  params.set("preset", next.preset);
  if (next.preset === "custom" && next.from && next.to) {
    params.set("from", next.from);
    params.set("to", next.to);
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function RangePicker({ preset, from, to }: RangePickerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState(from);
  const [customTo, setCustomTo] = useState(to);

  function selectPreset(next: RangePreset) {
    if (next === "custom") {
      setCustomFrom(from);
      setCustomTo(to);
      setCustomOpen(true);
      return;
    }
    router.push(buildHref(pathname, { preset: next }));
  }

  function applyCustom() {
    if (!customFrom || !customTo) return;
    router.push(buildHref(pathname, { preset: "custom", from: customFrom, to: customTo }));
    setCustomOpen(false);
  }

  return (
    <div className="w-full min-w-0 space-y-2" data-testid="range-picker">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:max-w-full md:flex-wrap md:overflow-visible md:px-0">
        {PRESETS.map((item) => {
          const active = preset === item.value;
          return (
            <button
              key={item.value}
              type="button"
              data-testid={`range-preset-${item.value}`}
              onClick={() => selectPreset(item.value)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium transition-colors md:h-9",
                active
                  ? "border-brand/30 bg-brand/10 text-brand"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <ResponsiveOverlay
        open={customOpen}
        onOpenChange={setCustomOpen}
        title="Custom range"
        description="Choose a start and end date (up to one year)."
        width="md"
        height="fit"
        footer={
          <Button type="button" className="w-full md:w-auto" onClick={applyCustom}>
            Apply range
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="report-from">From</Label>
            <Input
              id="report-from"
              type="date"
              data-testid="report-custom-from"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="report-to">To</Label>
            <Input
              id="report-to"
              type="date"
              data-testid="report-custom-to"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
            />
          </div>
        </div>
      </ResponsiveOverlay>
    </div>
  );
}
