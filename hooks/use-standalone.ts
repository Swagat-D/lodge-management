"use client";

import { useSyncExternalStore } from "react";

function readStandalone(): boolean {
  const media = window.matchMedia("(display-mode: standalone)").matches;
  const ios =
    "standalone" in navigator && Boolean((navigator as { standalone?: boolean }).standalone);
  return media || ios;
}

function subscribe(onStoreChange: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

export function useStandalone(): boolean {
  return useSyncExternalStore(subscribe, readStandalone, () => false);
}
