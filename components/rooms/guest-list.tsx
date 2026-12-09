"use client";

import { PencilSimple, Star, Trash } from "@phosphor-icons/react";
import { useState } from "react";
import type { GuestView } from "@/lib/dto/stays";
import { maskIdNumber } from "@/components/rooms/stay-helpers";
import { Button } from "@/components/ui/button";

type GuestListProps = {
  guests: GuestView[];
  onEdit?: (guest: GuestView) => void;
  onRemove?: (guest: GuestView) => void;
  readOnly?: boolean;
};

function idTypeLabel(idType: string): string {
  const words = idType.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Guests of one stay as rows in a single card: name, phone, masked ID with a reveal toggle. */
export function GuestList({ guests, onEdit, onRemove, readOnly }: GuestListProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <ul className="bg-card divide-border divide-y overflow-hidden rounded-xl border">
      {guests.map((guest) => {
        const showFull = revealed[guest.id];
        const idDisplay = showFull ? guest.idNumber : maskIdNumber(guest.idNumber);
        const extra = [
          guest.age != null ? `Age ${guest.age}` : null,
          guest.gender ? guest.gender.charAt(0) + guest.gender.slice(1).toLowerCase() : null,
        ].filter(Boolean);
        return (
          <li key={guest.id} className="flex items-start gap-2 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-foreground/90 flex items-center gap-1.5 font-medium">
                <span className="truncate">{guest.fullName}</span>
                {guest.isPrimary ? (
                  <>
                    <Star className="text-status-due size-3.5 shrink-0" weight="fill" aria-hidden />
                    <span className="text-muted-foreground text-xs font-normal">Primary</span>
                  </>
                ) : null}
              </p>
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-sm">
                <a
                  href={`tel:${guest.phone}`}
                  className="hover:text-foreground inline-flex min-h-11 items-center tabular-nums underline-offset-2 hover:underline"
                >
                  {guest.phone}
                </a>
                <span aria-hidden className="hidden sm:inline">
                  ·
                </span>
                <span className="flex basis-full items-center gap-x-1.5 sm:basis-auto">
                  <span className="tabular-nums">
                    {idTypeLabel(guest.idType)} {idDisplay}
                  </span>
                  <button
                    type="button"
                    aria-pressed={Boolean(showFull)}
                    aria-label={`${showFull ? "Hide" : "Show"} ID number for ${guest.fullName}`}
                    className="text-brand focus-visible:ring-ring/50 -mx-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md px-1 text-sm font-medium outline-none hover:underline focus-visible:ring-3"
                    onClick={() =>
                      setRevealed((prev) => ({ ...prev, [guest.id]: !prev[guest.id] }))
                    }
                  >
                    {showFull ? "Hide" : "Show"}
                  </button>
                </span>
              </div>
              {extra.length > 0 ? (
                <p className="text-muted-foreground/80 text-xs">{extra.join(" · ")}</p>
              ) : null}
            </div>
            {!readOnly ? (
              <div className="-mr-2 flex shrink-0">
                {onEdit ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground size-11"
                    aria-label={`Edit ${guest.fullName}`}
                    onClick={() => onEdit(guest)}
                  >
                    <PencilSimple className="size-4" />
                  </Button>
                ) : null}
                {onRemove ? (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="text-muted-foreground size-11"
                    aria-label={`Remove ${guest.fullName}`}
                    onClick={() => onRemove(guest)}
                  >
                    <Trash className="size-4" />
                  </Button>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
