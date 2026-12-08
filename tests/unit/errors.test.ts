import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";

describe("AppError", () => {
  it("AppError keeps code, message and fieldErrors and is instanceof Error", () => {
    const fieldErrors = { email: ["Required"] };
    const error = new AppError("VALIDATION", "Invalid input", fieldErrors);

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe("VALIDATION");
    expect(error.message).toBe("Invalid input");
    expect(error.fieldErrors).toEqual(fieldErrors);
    expect(error.name).toBe("AppError");
  });
});
