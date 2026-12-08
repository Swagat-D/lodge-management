"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type LastUpdatedSlotContextValue = {
  content: ReactNode | null;
  setContent: (node: ReactNode | null) => void;
};

const LastUpdatedSlotContext = createContext<LastUpdatedSlotContextValue | null>(null);

export function LastUpdatedSlotProvider({ children }: { children: ReactNode }) {
  const [content, setContentState] = useState<ReactNode | null>(null);
  const setContent = useCallback((node: ReactNode | null) => {
    setContentState(node);
  }, []);
  const value = useMemo(() => ({ content, setContent }), [content, setContent]);
  return (
    <LastUpdatedSlotContext.Provider value={value}>{children}</LastUpdatedSlotContext.Provider>
  );
}

export function useLastUpdatedSlot() {
  const ctx = useContext(LastUpdatedSlotContext);
  if (!ctx) {
    throw new Error("useLastUpdatedSlot must be used within LastUpdatedSlotProvider");
  }
  return ctx;
}

export function LastUpdatedSlot() {
  const ctx = useContext(LastUpdatedSlotContext);
  if (!ctx?.content) return null;
  return <div className="hidden items-center md:flex">{ctx.content}</div>;
}
