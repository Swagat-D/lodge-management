"use client";

import { useMemo, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const COMMON_ZONES = ["Asia/Kolkata", "Asia/Dubai", "Europe/London", "America/New_York"] as const;

type TimezoneComboboxProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  id?: string;
};

function orderedTimeZones() {
  const all = Intl.supportedValuesOf("timeZone");
  const commonSet = new Set<string>(COMMON_ZONES);
  const rest = all.filter((zone) => !commonSet.has(zone));
  // Keep preferred common names even if this runtime lists a legacy alias instead.
  return { common: [...COMMON_ZONES], rest };
}

export function TimezoneCombobox({ value, onChange, disabled, id }: TimezoneComboboxProps) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const zones = useMemo(() => orderedTimeZones(), []);

  function selectZone(zone: string) {
    onChange(zone);
    setOpen(false);
  }

  const list = (
    <Command>
      <CommandInput placeholder="Search timezone…" />
      <CommandList>
        <CommandEmpty>No timezone found.</CommandEmpty>
        <CommandGroup heading="Common">
          {zones.common.map((zone) => (
            <CommandItem
              key={zone}
              value={zone}
              data-checked={value === zone ? true : undefined}
              onSelect={() => selectZone(zone)}
            >
              <span className="truncate">{zone}</span>
              <Check
                className={cn("ml-auto size-4", value === zone ? "opacity-100" : "opacity-0")}
                weight="bold"
                aria-hidden
              />
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="All timezones">
          {zones.rest.map((zone) => (
            <CommandItem
              key={zone}
              value={zone}
              data-checked={value === zone ? true : undefined}
              onSelect={() => selectZone(zone)}
            >
              <span className="truncate">{zone}</span>
              <Check
                className={cn("ml-auto size-4", value === zone ? "opacity-100" : "opacity-0")}
                weight="bold"
                aria-hidden
              />
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </Command>
  );

  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              id={id}
              variant="outline"
              disabled={disabled}
              data-testid="timezone-combobox"
              className="h-11 w-full justify-between font-normal md:h-9"
            />
          }
        >
          <span className="truncate">{value || "Select timezone"}</span>
          <CaretDown className="size-4 shrink-0 opacity-60" weight="bold" aria-hidden />
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          {list}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <>
      <Button
        type="button"
        id={id}
        variant="outline"
        disabled={disabled}
        data-testid="timezone-combobox"
        className="h-11 w-full justify-between font-normal"
        onClick={() => setOpen(true)}
      >
        <span className="truncate">{value || "Select timezone"}</span>
        <CaretDown className="size-4 shrink-0 opacity-60" weight="bold" aria-hidden />
      </Button>
      <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
        <DrawerContent className="max-h-[85dvh] rounded-t-2xl">
          <DrawerHeader>
            <DrawerTitle>Timezone</DrawerTitle>
          </DrawerHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-2 pb-4">{list}</div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
