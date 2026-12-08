"use client";

import { createContext, useContext, type ReactNode } from "react";

const LodgeNameContext = createContext<string>("");

/** Lodge name for chrome that renders inside pages (the phone app header). */
export function LodgeNameProvider({ name, children }: { name: string; children: ReactNode }) {
  return <LodgeNameContext.Provider value={name}>{children}</LodgeNameContext.Provider>;
}

export function useLodgeName(): string {
  return useContext(LodgeNameContext);
}
