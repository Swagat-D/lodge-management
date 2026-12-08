/**
 * Open the MongoDB connection as soon as the server boots, so the first dashboard request
 * doesn't pay for DNS + TLS + auth to Atlas. Fire-and-forget: startup never waits or fails on it;
 * connectDB() retries on the first real request if this attempt fails.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { connectDB } = await import("@/lib/db/connect");
  connectDB().catch(() => {});
}
