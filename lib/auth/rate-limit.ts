type Entry = { count: number; resetAt: number };

export function createRateLimiter(options: { max: number; windowMs: number; now?: () => number }) {
  const store = new Map<string, Entry>();
  const now = options.now ?? Date.now;

  return {
    check(key: string): boolean {
      const entry = store.get(key);
      if (!entry) return true;
      if (now() >= entry.resetAt) {
        store.delete(key);
        return true;
      }
      return entry.count < options.max;
    },
    fail(key: string): void {
      const t = now();
      const entry = store.get(key);
      if (!entry || t >= entry.resetAt) {
        store.set(key, { count: 1, resetAt: t + options.windowMs });
        return;
      }
      entry.count += 1;
    },
    reset(key: string): void {
      store.delete(key);
    },
    resetAll(): void {
      store.clear();
    },
  };
}

export const loginLimiter = createRateLimiter({
  max: 5,
  windowMs: 15 * 60_000,
});
