import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./index.js";

const url = process.env.DATABASE_URL ?? "postgresql://truthcall:truthcall_dev_password@localhost:5432/truthcall";
const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

async function main() {
  const { db, client } = createDb(url);
  await migrate(db, { migrationsFolder });
  await client.end();
  console.log("Database migrations complete.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
