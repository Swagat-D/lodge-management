"use client";

import { useState } from "react";
import { CommandPalette, CommandPaletteTrigger } from "@/components/layout/command-palette";

export function CommandPaletteHost() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <CommandPaletteTrigger onOpen={() => setOpen(true)} />
      <CommandPalette open={open} onOpenChange={setOpen} />
    </>
  );
}
