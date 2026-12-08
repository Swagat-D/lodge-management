import { ZodError } from "zod";
import { unstable_rethrow } from "next/navigation";
import { AppError } from "@/lib/errors";
import type { ActionResult, AppErrorCode } from "@/lib/types";

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const flat = error.flatten().fieldErrors as Record<string, string[] | undefined>;
  const out: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(flat)) {
    if (value && value.length > 0) {
      out[key] = value;
    }
  }
  return out;
}

export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data };
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof AppError) {
      return {
        ok: false,
        code: error.code,
        error: error.message,
        fieldErrors: error.fieldErrors,
      };
    }

    if (error instanceof ZodError) {
      return {
        ok: false,
        code: "VALIDATION" satisfies AppErrorCode,
        error: "Please fix the highlighted fields.",
        fieldErrors: zodFieldErrors(error),
      };
    }

    if (isDuplicateKey(error)) {
      return {
        ok: false,
        code: "CONFLICT",
        error: "That already exists.",
      };
    }

    console.error(error);
    return {
      ok: false,
      code: "CONFLICT",
      error: "Something went wrong. Please try again.",
    };
  }
}
