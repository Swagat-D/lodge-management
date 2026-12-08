import mongoose from "mongoose";
import { describe, expect, it } from "vitest";

describe("mongo smoke", () => {
  it("connects to the in-memory replica set", () => {
    expect(mongoose.connection.readyState).toBe(1);
  });

  it("supports transactions", async () => {
    const collection = mongoose.connection.collection("smoke_tx");
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        await collection.insertOne({ ok: true }, { session });
      });
    } finally {
      await session.endSession();
    }

    expect(await collection.countDocuments({})).toBe(1);
  });
});
