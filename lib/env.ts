import { z } from "zod";

const envSchema = z.object({
  MONGODB_URI: z.string().min(1),
  SEED_SUPERADMIN_EMAIL: z.string().email().default("superadmin@lodge.test"),
  SEED_SUPERADMIN_PASSWORD: z.string().min(1).default("Password123!"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;

  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => issue.path.join(".") || "unknown")
      .filter((key, index, arr) => arr.indexOf(key) === index);
    throw new Error(`Invalid environment: ${issues.join(", ")}`);
  }

  cached = result.data;
  return cached;
}

export function resetEnvCache(): void {
  cached = null;
}
