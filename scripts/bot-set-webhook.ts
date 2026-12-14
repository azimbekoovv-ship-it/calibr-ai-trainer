async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim()?.replace(/\/+$/, "");
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

  if (!token) {
    console.error("Ошибка: TELEGRAM_BOT_TOKEN не задан.");
    process.exit(1);
  }
  if (!appUrl || !appUrl.startsWith("https://")) {
    console.error("Ошибка: NEXT_PUBLIC_APP_URL должен быть публичным HTTPS-адресом (например https://your-app.vercel.app).");
    process.exit(1);
  }

  const webhookUrl = `${appUrl}/api/telegram/webhook`;
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      ...(secret ? { secret_token: secret } : {}),
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.ok) {
    console.error("Не удалось установить webhook:", data);
    process.exit(1);
  }

  console.log(`Webhook успешно зарегистрирован: ${webhookUrl}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
