"use client";

import { useSyncExternalStore } from "react";
import { isKeyboardOpen } from "@/components/shell/nav-config";

function subscribe(onStoreChange: () => void) {
  const vv = window.visualViewport;
  if (!vv) {
    window.addEventListener("resize", onStoreChange);
    return () => window.removeEventListener("resize", onStoreChange);
  }
  vv.addEventListener("resize", onStoreChange);
  vv.addEventListener("scroll", onStoreChange);
  return () => {
    vv.removeEventListener("resize", onStoreChange);
    vv.removeEventListener("scroll", onStoreChange);
  };
}

function getSnapshot() {
  const vvHeight = window.visualViewport?.height ?? window.innerHeight;
  return isKeyboardOpen(vvHeight, window.innerHeight);
}

function getServerSnapshot() {
  return false;
}

export function useKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export { isKeyboardOpen };
