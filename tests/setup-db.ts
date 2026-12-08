import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, inject } from "vitest";
import * as models from "@/lib/db/models";

function withDbName(uri: string, dbName: string): string {
  const [base, query] = uri.split("?");
  const match = base.match(/^(mongodb(?:\+srv)?:\/\/[^/?]+)(?:\/.*)?$/);
  if (!match) {
    throw new Error(`Invalid mongo URI: ${uri}`);
  }
  const next = `${match[1]}/${dbName}`;
  return query ? `${next}?${query}` : next;
}

beforeAll(async () => {
  const mongoUri = inject("mongoUri");
  const dbName = `test_${process.env.VITEST_POOL_ID ?? "0"}`;
  const uri = withDbName(mongoUri, dbName);
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  await Promise.all(Object.values(models).map((m) => m.init()));
});

afterEach(async () => {
  for (const c of Object.values(mongoose.connection.collections)) {
    await c.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
