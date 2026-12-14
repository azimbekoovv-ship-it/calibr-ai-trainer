import { NextResponse } from "next/server";
import { webhookCallback } from "grammy";
import { createTelegramBot } from "@/lib/telegram/bot";

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json({ error: "TELEGRAM_BOT_TOKEN is not configured." }, { status: 503 });
  }

  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const incomingSecret = request.headers.get("x-telegram-bot-api-secret-token")?.trim();
    if (incomingSecret !== expectedSecret) {
      return NextResponse.json({ error: "Invalid webhook secret token." }, { status: 401 });
    }
  }

  try {
    const bot = createTelegramBot(token);
    const handler = webhookCallback(bot, "std/http");
    return await handler(request);
  } catch (error) {
    console.error("[POST /api/telegram/webhook]", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    mode: "webhook",
  });
}
