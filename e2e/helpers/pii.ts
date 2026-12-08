import { expect, type Page, type Response } from "@playwright/test";
import { SEED_PII_STRINGS } from "@/lib/seed/data";

const TEXT_TYPES = ["text/", "application/json", "application/javascript"];

function isTextual(response: Response): boolean {
  const contentType = response.headers()["content-type"] ?? "";
  if (TEXT_TYPES.some((prefix) => contentType.includes(prefix))) return true;
  if (contentType.includes("text/x-component")) return true;
  return false;
}

export function collectBodies(page: Page): () => Promise<string> {
  const chunks: string[] = [];

  page.on("response", (response) => {
    if (!isTextual(response)) return;
    void response
      .text()
      .then((text) => {
        chunks.push(text);
      })
      .catch(() => {
        // Ignore binary / aborted bodies.
      });
  });

  return async () => {
    // Let in-flight response.text() settle.
    await new Promise((resolve) => setTimeout(resolve, 50));
    return chunks.join("\n");
  };
}

export async function expectNoPii(text: string) {
  for (const value of SEED_PII_STRINGS) {
    expect(text.includes(value), `leaked: ${value}`).toBe(false);
  }
}
