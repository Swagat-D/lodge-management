import { expect, type APIRequestContext } from "@playwright/test";

export async function resetDb(request: APIRequestContext, options: { empty?: boolean } = {}) {
  const query = options.empty ? "?empty=1" : "";
  const response = await request.post(`/api/test-reset${query}`);
  expect(response.status()).toBe(200);
}
