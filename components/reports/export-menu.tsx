"use client";

import { useState } from "react";
import { CaretDown, DownloadSimple } from "@phosphor-icons/react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResponsiveOverlay } from "@/components/shell/responsive-overlay";
import { headerChip } from "@/components/shell/header-chip";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ExportMenuProps = {
  from: string;
  to: string;
  canSeeGuests: boolean;
  /** Compact icon trigger for the phone AppHeader. */
  mobile?: boolean;
};

type ExportItem = {
  label: string;
  type: string;
  format: "xlsx" | "csv";
  guestsOnly?: boolean;
};

const ITEMS: ExportItem[] = [
  { label: "Occupancy summary (Excel)", type: "occupancy", format: "xlsx" },
  { label: "Occupancy summary (CSV)", type: "occupancy", format: "csv" },
  { label: "Guest register (Excel)", type: "guests", format: "xlsx", guestsOnly: true },
  { label: "Guest register (CSV)", type: "guests", format: "csv", guestsOnly: true },
  { label: "Stay ledger (Excel)", type: "stays", format: "xlsx", guestsOnly: true },
  { label: "Stay ledger (CSV)", type: "stays", format: "csv", guestsOnly: true },
];

function exportHref(from: string, to: string, type: string, format: string) {
  const params = new URLSearchParams({ type, from, to, format });
  return `/api/export?${params.toString()}`;
}

export function ExportMenu({ from, to, canSeeGuests, mobile = false }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const visible = ITEMS.filter((item) => !item.guestsOnly || canSeeGuests);

  if (mobile) {
    return (
      <>
        <button
          type="button"
          aria-label="Export"
          data-testid="export-menu-mobile"
          className={headerChip()}
          onClick={() => setOpen(true)}
        >
          <DownloadSimple className="size-5" weight="regular" />
        </button>
        <ResponsiveOverlay
          open={open}
          onOpenChange={setOpen}
          title="Export"
          width="md"
          height="fit"
        >
          <div className="flex flex-col gap-1" data-testid="export-menu">
            {visible.map((item) => (
              <a
                key={`${item.type}-${item.format}`}
                href={exportHref(from, to, item.type, item.format)}
                download
                className="hover:bg-muted flex min-h-11 items-center rounded-lg px-3 text-sm font-medium"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </a>
            ))}
          </div>
        </ResponsiveOverlay>
      </>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="export-menu-trigger"
        data-primary-action=""
        className={cn(buttonVariants({ variant: "brand" }), "gap-1.5")}
      >
        <DownloadSimple className="size-4" weight="bold" />
        Export
        <CaretDown className="size-3.5 opacity-70" weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56" data-testid="export-menu">
        {visible.map((item) => (
          <DropdownMenuItem
            key={`${item.type}-${item.format}`}
            render={<a href={exportHref(from, to, item.type, item.format)} download />}
          >
            {item.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
