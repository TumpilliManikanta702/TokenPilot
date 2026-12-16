import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { getServerEnv } from "@/lib/env";
import * as schema from "./schema";

export type TokenPilotDb = NeonHttpDatabase<typeof schema>;

let cachedDb: TokenPilotDb | null = null;

export function getDb(): TokenPilotDb | null {
  const { DATABASE_URL } = getServerEnv();
  if (!DATABASE_URL) {
    return null;
  }

  if (cachedDb && process.env.NODE_ENV !== "test") {
    return cachedDb;
  }

  const sql = neon(DATABASE_URL);
  const db = drizzle(sql, { schema });

  if (process.env.NODE_ENV !== "test") {
    cachedDb = db;
  }

  return db;
}

export * from "./schema";
