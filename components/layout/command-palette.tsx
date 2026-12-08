"use client";

import { Bed, MagnifyingGlass, SquaresFour, User } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { searchEverythingAction, type SearchEverythingResult } from "@/lib/actions/search";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

const EMPTY: SearchEverythingResult = { rooms: [], guests: [], navigation: [] };

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchEverythingResult>(EMPTY);
  const [, startTransition] = useTransition();

  const runSearch = useEffectEvent((q: string) => {
    startTransition(() => {
      void searchEverythingAction({ q }).then((result) => {
        if (result.ok) setResults(result.data);
        else setResults(EMPTY);
      });
    });
  });

  useEffect(() => {
    if (!open) return;
    const handle = window.setTimeout(() => runSearch(query), 200);
    return () => window.clearTimeout(handle);
  }, [query, open]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setQuery("");
      setResults(EMPTY);
    }
    onOpenChange(next);
  }

  function go(href: string) {
    handleOpenChange(false);
    router.push(href);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Command palette"
      description="Search rooms, guests and pages"
    >
      <Command data-testid="command-palette" shouldFilter={false} className="rounded-xl">
        <CommandInput
          placeholder="Search rooms, guests, pages…"
          value={query}
          onValueChange={setQuery}
          data-testid="command-palette-input"
        />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          {results.rooms.length > 0 ? (
            <CommandGroup heading="Rooms">
              {results.rooms.map((room) => (
                <CommandItem
                  key={room.id}
                  value={`room-${room.number}`}
                  onSelect={() => go(`/dashboard?q=${encodeURIComponent(room.number)}`)}
                  data-testid={`command-room-${room.number}`}
                >
                  <Bed className="size-4" weight="regular" />
                  Room {room.number}
                  <span className="text-muted-foreground ml-auto text-xs">{room.status}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {results.guests.length > 0 ? (
            <CommandGroup heading="Guests">
              {results.guests.map((guest) => (
                <CommandItem
                  key={`${guest.roomId}-${guest.guestName}`}
                  value={`guest-${guest.guestName}-${guest.roomNumber}`}
                  onSelect={() => go(`/rooms/${guest.roomId}`)}
                >
                  <User className="size-4" weight="regular" />
                  {guest.guestName}
                  <span className="text-muted-foreground ml-auto text-xs">
                    Room {guest.roomNumber}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
          {results.navigation.length > 0 ? (
            <CommandGroup heading="Navigation">
              {results.navigation.map((item) => (
                <CommandItem
                  key={item.href}
                  value={`nav-${item.title}`}
                  onSelect={() => go(item.href)}
                >
                  <SquaresFour className="size-4" weight="regular" />
                  {item.title}
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

export function CommandPaletteTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      data-testid="command-palette-trigger"
      onClick={onOpen}
      className="text-muted-foreground hover:bg-muted hover:text-foreground hidden h-8 items-center gap-2 rounded-lg border px-2 text-sm md:inline-flex"
      aria-label="Open command palette"
    >
      <MagnifyingGlass className="size-4" weight="regular" />
      <span className="hidden lg:inline">Search</span>
      <span
        aria-hidden
        className="bg-muted text-foreground/70 font-display pointer-events-none hidden rounded px-1.5 text-[10px] font-medium sm:inline"
      >
        ⌘K
      </span>
    </button>
  );
}
