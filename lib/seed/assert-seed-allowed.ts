/** Pure helper so seed refuses production unless `--force` is passed. */
export function assertSeedAllowed(env: { NODE_ENV?: string }, argv: readonly string[]): void {
  if (env.NODE_ENV === "production" && !argv.includes("--force")) {
    throw new Error(
      "Refusing to seed in production. Pass --force if you really mean it (never do this on a live lodge).",
    );
  }
}
