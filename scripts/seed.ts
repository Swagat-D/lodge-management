import { connectDB } from "@/lib/db/connect";
import { getEnv } from "@/lib/env";
import { assertSeedAllowed } from "@/lib/seed/assert-seed-allowed";
import { SEED_PASSWORD, SEED_USERS } from "@/lib/seed/data";
import { seedDatabase } from "@/lib/seed";
import mongoose from "mongoose";

async function main() {
  assertSeedAllowed(process.env, process.argv);
  await connectDB();
  const counts = await seedDatabase();
  const env = getEnv();

  console.log("Seed complete:", counts);
  console.log("Logins (password for all unless overridden):");
  for (const user of SEED_USERS) {
    const email = user.role === "SUPER_ADMIN" ? env.SEED_SUPERADMIN_EMAIL : user.email;
    const password = user.role === "SUPER_ADMIN" ? env.SEED_SUPERADMIN_PASSWORD : SEED_PASSWORD;
    console.log(`  ${user.role}: ${email} / ${password}`);
  }

  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
