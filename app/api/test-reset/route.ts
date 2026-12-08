import { connectDB } from "@/lib/db/connect";
import { loginLimiter } from "@/lib/auth/rate-limit";
import { seedDatabase } from "@/lib/seed";

export async function POST(request: Request) {
  if (process.env.E2E !== "1") {
    return new Response(null, { status: 404 });
  }

  const empty = new URL(request.url).searchParams.get("empty") === "1";
  await connectDB();
  await seedDatabase({ keepUsers: true, empty });
  loginLimiter.resetAll();
  return Response.json({ ok: true });
}
