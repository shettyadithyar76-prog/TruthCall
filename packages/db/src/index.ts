import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.js";

export * from "./schema.js";

export function createDb(connectionString: string) {
  // shortcut: disable prepared statements for PgBouncer/Neon pooler compatibility
  const client = postgres(connectionString, { prepare: false });
  return {
    db: drizzle(client, { schema }),
    client
  };
}

export type TruthCallDb = ReturnType<typeof createDb>["db"];
