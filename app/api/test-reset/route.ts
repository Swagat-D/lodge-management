import { connectDB } from "@/lib/db/connect";
import { loginLimiter } from "@/lib/auth/rate-limit";
import { seedDatabase } from "@/lib/seed";

export async function POST() {
  if (process.env.E2E !== "1") {
    return new Response(null, { status: 404 });
  }

  await connectDB();
  await seedDatabase({ keepUsers: true });
  loginLimiter.resetAll();
  return Response.json({ ok: true });
}
