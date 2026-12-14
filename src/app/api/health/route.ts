import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { getAIProviderStatus } from "@/lib/ai/router";

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  let dbConnected = false;

  if (dbConfigured) {
    try {
      const db = getDb();
      await db.execute(sql`SELECT 1`);
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  const ai = getAIProviderStatus();

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    database: {
      configured: dbConfigured,
      connected: dbConnected,
    },
    ai: {
      ready: ai.ready,
      primary: ai.primary,
    },
    telegram: {
      configured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    },
  });
}
