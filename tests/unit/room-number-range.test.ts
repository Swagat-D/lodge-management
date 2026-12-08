import { describe, expect, it } from "vitest";
import { generateRoomNumbers } from "@/lib/utils/room-numbers";

describe("generateRoomNumbers", () => {
  it("plain range", () => {
    expect(generateRoomNumbers({ prefix: "", start: 101, end: 105 })).toEqual([
      "101",
      "102",
      "103",
      "104",
      "105",
    ]);
  });

  it("prefix + pad", () => {
    expect(generateRoomNumbers({ prefix: "G", start: 1, end: 3, padTo: 2 })).toEqual([
      "G01",
      "G02",
      "G03",
    ]);
  });

  it("single room", () => {
    expect(generateRoomNumbers({ start: 42, end: 42 })).toEqual(["42"]);
  });

  it("padTo smaller than the digit count (no truncation)", () => {
    expect(generateRoomNumbers({ prefix: "", start: 100, end: 102, padTo: 2 })).toEqual([
      "100",
      "101",
      "102",
    ]);
  });
});
