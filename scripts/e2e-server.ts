import { spawn, type ChildProcess } from "node:child_process";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { seedDatabase } from "@/lib/seed";

async function main() {
  const rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = rs.getUri("lodge_e2e");

  process.env.MONGODB_URI = uri;
  process.env.E2E = "1";

  await mongoose.connect(uri);
  await seedDatabase();
  await mongoose.disconnect();

  const child: ChildProcess = spawn("npx", ["next", "start", "-p", "3100"], {
    stdio: "inherit",
    env: {
      ...process.env,
      MONGODB_URI: uri,
      E2E: "1",
      NODE_ENV: "production",
    },
  });

  const shutdown = async (code = 0) => {
    if (child.pid) {
      child.kill("SIGTERM");
    }
    await rs.stop();
    process.exit(code);
  };

  process.on("SIGINT", () => {
    void shutdown(0);
  });
  process.on("SIGTERM", () => {
    void shutdown(0);
  });

  child.on("exit", (code) => {
    void (async () => {
      await rs.stop();
      process.exit(code ?? 0);
    })();
  });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
