import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type CalibrDb = NeonHttpDatabase<typeof schema>;

export class DatabaseNotConfiguredError extends Error {
  code = "DB_NOT_CONFIGURED" as const;
  constructor() {
    super("DATABASE_URL не задан. Добавьте строку подключения PostgreSQL (Neon или локальную) в .env.local.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

let cachedDb: CalibrDb | null = null;
let cachedPool: Pool | null = null;

function createDb(): CalibrDb {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new DatabaseNotConfiguredError();
  }

  if (url.includes("neon.tech")) {
    const sql = neon(url);
    return drizzleNeon(sql, { schema });
  }

  if (!cachedPool) {
    cachedPool = new Pool({ connectionString: url, max: 5 });
  }
  return drizzlePg(cachedPool, { schema }) as unknown as CalibrDb;
}

export function getDb(): CalibrDb {
  if (!cachedDb) {
    cachedDb = createDb();
  }
  return cachedDb;
}

export { schema };
