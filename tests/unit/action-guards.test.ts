import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ACTIONS_DIR = path.join(process.cwd(), "lib/actions");
const ALLOW_LIST = new Set(["loginAction"]);

describe("action guards", () => {
  it("every exported action calls a guard (except allow-list)", () => {
    const files = readdirSync(ACTIONS_DIR).filter(
      (name) => name.endsWith(".ts") && name !== "_run.ts",
    );

    const failures: string[] = [];

    for (const file of files) {
      const source = readFileSync(path.join(ACTIONS_DIR, file), "utf8");
      const exportRegex = /export async function (\w+)\(/g;
      let match: RegExpExecArray | null;
      const names: string[] = [];
      while ((match = exportRegex.exec(source))) {
        names.push(match[1]!);
      }

      for (const name of names) {
        if (ALLOW_LIST.has(name)) continue;
        const start = source.indexOf(`export async function ${name}(`);
        const nextExport = source.indexOf("export ", start + 1);
        const body = nextExport === -1 ? source.slice(start) : source.slice(start, nextExport);
        const guarded =
          body.includes("requirePermission(") ||
          body.includes("requireUser(") ||
          body.includes("getSessionUser(");
        if (!guarded) {
          failures.push(`${file}:${name}`);
        }
      }
    }

    expect(failures, failures.join(", ")).toEqual([]);
  });
});
