"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { MapPin, Phone, PencilSimple } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import type { SettingsView } from "@/lib/services/settings";
import { useNow } from "@/hooks/use-now";
import {
  SettingsEditDialog,
  type SettingsEditSection,
} from "@/components/settings/settings-edit-dialog";
import { LodgeSeal } from "@/components/shell/lodge-seal";
import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

type SettingsScreenProps = {
  settings: SettingsView;
  /** Server time when the page was rendered; the clock uses it until the browser takes over. */
  generatedAt: string;
  initialEdit: SettingsEditSection | null;
  shareLinks?: ReactNode;
};

/** "11:00" → "11:00 AM" */
function twelveHour(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return format(new Date(2000, 0, 1, h ?? 0, m ?? 0), "h:mm a");
}

function utcOffset(timezone: string, at: Date): string {
  try {
    const part = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      timeZoneName: "shortOffset",
    })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName");
    return part?.value ?? "";
  } catch {
    return "";
  }
}

/** Lodge card, checkout and lodge-time tiles, then share links. */
export function SettingsScreen({
  settings,
  generatedAt,
  initialEdit,
  shareLinks,
}: SettingsScreenProps) {
  const [edit, setEdit] = useState<SettingsEditSection | null>(initialEdit);
  // Ticks every second so the lodge clock is visibly live.
  const nowMs = useNow(1000) || Date.parse(generatedAt);
  const lodgeNow = new TZDate(nowMs, settings.timezone);
  const offset = utcOffset(settings.timezone, new Date(nowMs));

  return (
    <Page
      title="Settings"
      description="Your lodge, its clock, and the boards you share."
      back={{ href: "/more" }}
    >
      <div className="w-full space-y-8 md:space-y-10">
        <section
          aria-label="Lodge"
          className="grid gap-3 md:gap-4 xl:grid-cols-[minmax(0,1.5fr)_1fr_1fr]"
        >
          <div
            className="bg-card flex items-start gap-4 rounded-2xl border p-4 md:gap-5 md:p-6"
            data-testid="settings-lodge-card"
          >
            <LodgeSeal
              name={settings.lodgeName}
              className="size-14 border-2 text-base md:size-16 md:text-lg"
            />
            <div className="min-w-0 flex-1">
              <h2
                className="font-display truncate text-xl font-semibold tracking-tight md:text-2xl"
                data-testid="settings-lodge-title"
              >
                {settings.lodgeName}
              </h2>
              <dl className="text-muted-foreground mt-1.5 space-y-1 text-sm">
                <div className="flex items-start gap-2">
                  <dt className="sr-only">Address</dt>
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <dd className="min-w-0 break-words">
                    {settings.address || <span className="italic">No address yet</span>}
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="sr-only">Phone</dt>
                  <Phone className="size-4 shrink-0" aria-hidden />
                  <dd className="tabular-nums">
                    {settings.phone || <span className="italic">No phone yet</span>}
                  </dd>
                </div>
              </dl>
              <Button
                type="button"
                variant="outline"
                className="mt-4 min-h-11 md:min-h-9"
                data-testid="settings-edit-details"
                onClick={() => setEdit("details")}
              >
                <PencilSimple className="size-4" />
                Edit details
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 md:gap-4 xl:contents">
            <Tile
              label="Checkout time"
              value={twelveHour(settings.checkoutTime)}
              testId="settings-checkout-tile"
              onChange={() => setEdit("time")}
              changeLabel="Change checkout time"
              hint="Rooms are due out then"
            >
              Rooms checking out today get a{" "}
              <span className="stamp mx-0.5 inline-flex scale-90 align-middle">
                <span>Out</span>
              </span>{" "}
              stamp, and turn late after this.
            </Tile>
            <Tile
              label="Lodge time"
              value={format(lodgeNow, "h:mm:ss a")}
              testId="settings-time-tile"
              onChange={() => setEdit("time")}
              changeLabel="Change timezone"
              hint={settings.timezone}
            >
              <span data-testid="settings-timezone">{settings.timezone}</span>
              {offset ? ` (${offset})` : ""}. Stays and reports use this clock.
            </Tile>
          </div>
        </section>

        {shareLinks}
      </div>

      <SettingsEditDialog
        section={edit}
        settings={settings}
        onOpenChange={(open) => {
          if (!open) setEdit(null);
        }}
      />
    </Page>
  );
}

function Tile({
  label,
  value,
  children,
  testId,
  onChange,
  changeLabel,
  hint,
}: {
  label: string;
  value: string;
  /** Short line shown on phones instead of the full explanation. */
  hint: string;
  children: ReactNode;
  testId: string;
  onChange: () => void;
  changeLabel: string;
}) {
  return (
    <div className="bg-card flex flex-col rounded-2xl border p-4 md:p-5" data-testid={testId}>
      <p className="text-muted-foreground text-xs font-medium md:text-[13px]">{label}</p>
      <p
        className="font-display mt-1 text-2xl font-medium tracking-tight tabular-nums md:text-[30px]"
        suppressHydrationWarning
      >
        {value}
      </p>
      <p className="text-muted-foreground mt-0.5 truncate text-xs sm:hidden">{hint}</p>
      <p className="text-muted-foreground mt-1 hidden text-[13px] text-pretty sm:block">
        {children}
      </p>
      <button
        type="button"
        onClick={onChange}
        aria-label={changeLabel}
        data-testid={`${testId}-change`}
        className="text-brand mt-auto -mb-2 inline-flex min-h-11 items-center self-start pt-2 text-[13px] font-semibold hover:underline"
      >
        Change
      </button>
    </div>
  );
}
