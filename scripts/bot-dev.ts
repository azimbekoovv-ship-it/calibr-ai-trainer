import { createTelegramBot } from "../src/lib/telegram/bot";

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("Ошибка: TELEGRAM_BOT_TOKEN не задан в .env.local");
    process.exit(1);
  }

  const bot = createTelegramBot(token);
  await bot.api.deleteWebhook({ drop_pending_updates: false });
  console.log("CALIBR Telegram Bot запущен локально (long-polling). Нажмите Ctrl+C для остановки.");
  await bot.start();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
