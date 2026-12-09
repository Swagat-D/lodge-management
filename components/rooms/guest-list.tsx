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

export function GuestList({ guests, onEdit, onRemove, readOnly }: GuestListProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <ul className="space-y-2">
      {guests.map((guest) => {
        const showFull = revealed[guest.id];
        const idDisplay = showFull ? guest.idNumber : maskIdNumber(guest.idNumber);
        return (
          <li key={guest.id} className="rounded-xl border p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="flex items-center gap-1.5 font-medium">
                  {guest.fullName}
                  {guest.isPrimary ? (
                    <Star className="size-3.5 text-amber-600" weight="fill" aria-label="Primary" />
                  ) : null}
                </p>
                <a
                  href={`tel:${guest.phone}`}
                  className="text-muted-foreground inline-flex min-h-11 items-center text-sm underline-offset-2 hover:underline"
                >
                  {guest.phone}
                </a>
                <p className="text-muted-foreground text-sm">
                  {guest.idType.replaceAll("_", " ")} · {idDisplay}{" "}
                  <button
                    type="button"
                    className="text-foreground underline-offset-2 hover:underline"
                    data-qa-inline
                    onClick={() =>
                      setRevealed((prev) => ({ ...prev, [guest.id]: !prev[guest.id] }))
                    }
                  >
                    {showFull ? "Hide" : "Show"}
                  </button>
                </p>
                {guest.age != null || guest.gender ? (
                  <p className="text-muted-foreground text-sm">
                    {[guest.age != null ? `Age ${guest.age}` : null, guest.gender?.toLowerCase()]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                ) : null}
              </div>
              {!readOnly ? (
                <div className="flex shrink-0 gap-1">
                  {onEdit ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-11"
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
                      className="size-11"
                      aria-label={`Remove ${guest.fullName}`}
                      onClick={() => onRemove(guest)}
                    >
                      <Trash className="size-4" />
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
