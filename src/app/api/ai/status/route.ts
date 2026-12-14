import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getAIProviderStatus } from "@/lib/ai/router";

export async function GET() {
  const ai = getAIProviderStatus();
  return NextResponse.json({
    dbConfigured: isDatabaseConfigured(),
    telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    telegramUsername: process.env.TELEGRAM_BOT_USERNAME?.trim() || null,
    ...ai,
  });
}
