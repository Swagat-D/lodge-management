"use client";

import { useSyncExternalStore } from "react";

type Clock = {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => number;
};

const clocks = new Map<number, Clock>();

/**
 * One shared ticking store per interval. `subscribe` and `getSnapshot` are created once and
 * reused, and the snapshot only changes when the timer ticks. Both matter: an inline subscribe
 * makes React resubscribe on every render, and a snapshot that changes on every read
 * (`Date.now()`) makes React re-render forever ("Maximum update depth exceeded").
 */
function createClock(intervalMs: number): Clock {
  let now = 0;
  let timer: number | undefined;
  const listeners = new Set<() => void>();

  return {
    subscribe(onChange) {
      listeners.add(onChange);
      if (timer === undefined) {
        timer = window.setInterval(() => {
          now = Date.now();
          listeners.forEach((listener) => listener());
        }, intervalMs);
      }
      return () => {
        listeners.delete(onChange);
        if (listeners.size === 0 && timer !== undefined) {
          window.clearInterval(timer);
          timer = undefined;
        }
      };
    },
    getSnapshot() {
      if (now === 0) now = Date.now();
      return now;
    },
  };
}

function clockFor(intervalMs: number): Clock {
  let clock = clocks.get(intervalMs);
  if (!clock) {
    clock = createClock(intervalMs);
    clocks.set(intervalMs, clock);
  }
  return clock;
}

function getServerSnapshot() {
  return 0;
}

/** Current time in ms, refreshed every `intervalMs`. Returns 0 during SSR and hydration. */
export function useNow(intervalMs: number): number {
  const clock = clockFor(intervalMs);
  return useSyncExternalStore(clock.subscribe, clock.getSnapshot, getServerSnapshot);
}
