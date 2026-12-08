"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type PagePrimaryContextValue = {
  stickyPrimaryCount: number;
  registerStickyPrimary: () => () => void;
};

const PagePrimaryContext = createContext<PagePrimaryContextValue>({
  stickyPrimaryCount: 0,
  registerStickyPrimary: () => () => undefined,
});

export function PagePrimaryProvider({ children }: { children: ReactNode }) {
  const [stickyPrimaryCount, setStickyPrimaryCount] = useState(0);

  const registerStickyPrimary = useCallback(() => {
    setStickyPrimaryCount((count) => count + 1);
    return () => setStickyPrimaryCount((count) => Math.max(0, count - 1));
  }, []);

  const value = useMemo(
    () => ({ stickyPrimaryCount, registerStickyPrimary }),
    [stickyPrimaryCount, registerStickyPrimary],
  );

  return <PagePrimaryContext.Provider value={value}>{children}</PagePrimaryContext.Provider>;
}

export function useStickyPrimaryActive() {
  return useContext(PagePrimaryContext).stickyPrimaryCount > 0;
}

export function useRegisterStickyPrimary(active: boolean) {
  const { registerStickyPrimary } = useContext(PagePrimaryContext);

  useEffect(() => {
    if (!active) return;
    return registerStickyPrimary();
  }, [active, registerStickyPrimary]);
}
