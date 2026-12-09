import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import mongoose from "mongoose";
import { hashPassword } from "@/lib/auth/password";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/lib/db/models/user";
import { passwordSchema } from "@/lib/validation/users";

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

async function promptPassword(): Promise<string> {
  const fromEnv = process.env.SEED_SUPERADMIN_PASSWORD;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();

  const rl = createInterface({ input, output });
  try {
    const password = await rl.question("Password (min 8 chars, letter + number): ");
    return password.trim();
  } finally {
    rl.close();
  }
}

async function main() {
  const email = argValue("--email");
  const name = argValue("--name");
  if (!email || !name) {
    console.error(
      'Usage: npm run create-superadmin -- --email you@example.com --name "Owner Name"',
    );
    process.exit(1);
  }

  const password = await promptPassword();
  passwordSchema.parse(password);

  await connectDB();
  const existing = await User.findOne({ email: email.toLowerCase() }).lean();
  if (existing) {
    console.error(`A user with email ${email} already exists.`);
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: "SUPER_ADMIN",
    isActive: true,
  });

  console.log(`Created SUPER_ADMIN ${name} <${email}>.`);
  await mongoose.disconnect();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
