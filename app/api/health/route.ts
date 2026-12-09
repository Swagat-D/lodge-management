import { connectDB } from "@/lib/db/connect";

export async function GET() {
  try {
    await connectDB();
    return Response.json({ ok: true, db: "up" });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503 });
  }
}
