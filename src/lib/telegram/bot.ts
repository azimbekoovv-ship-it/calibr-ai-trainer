import { Bot, type Context } from "grammy";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import type { TelegramStateJson } from "@/db/schema";
import { INTERVIEW_DOMAINS } from "@/data/interview-domains";
import { METHODOLOGY_MAP, type MethodologyCode } from "@/data/methodologies";
import { generateTelegramLinkCode } from "@/lib/auth/session";
import { transcribeAudioBuffer } from "@/lib/ai/speech";
import {
  createTrainingSession,
  finishTrainingSession,
  getSessionForUser,
  getSessionHint,
  respondToSession,
} from "@/lib/services/training-service";
import {
  activeSessionKeyboard,
  interviewDomainsKeyboard,
  interviewFormatsKeyboard,
  mainMenuKeyboard,
  resumeGapKeyboard,
  salesFormatsKeyboard,
  salesMethodologiesKeyboard,
  summaryKeyboard,
} from "./keyboards";

function getAppPublicUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (url) return url.replace(/\/+$/, "");
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl) return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return undefined;
}

function truncateTelegram(text: string, max = 3800): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 3)}...`;
}

async function resolveTelegramContext(ctx: Context): Promise<{
  chatId: string;
  user: typeof schema.users.$inferSelect;
  tgSession: typeof schema.telegramSessions.$inferSelect;
}> {
  const chatId = String(ctx.chat?.id ?? ctx.from?.id ?? "");
  const username = ctx.from?.username || null;
  const firstName = ctx.from?.first_name || "Участник";

  const db = getDb();
  let tgRows = await db
    .select()
    .from(schema.telegramSessions)
    .where(eq(schema.telegramSessions.chatId, chatId))
    .limit(1);

  let user: typeof schema.users.$inferSelect | undefined;

  if (tgRows[0]) {
    const uRows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, tgRows[0].userId))
      .limit(1);
    user = uRows[0];
  }

  if (!user) {
    const existingByChat = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.telegramChatId, chatId))
      .limit(1);
    user = existingByChat[0];
  }

  if (!user) {
    const [createdUser] = await db
      .insert(schema.users)
      .values({
        name: firstName,
        isGuest: true,
        telegramChatId: chatId,
        telegramUsername: username,
        telegramLinkCode: generateTelegramLinkCode(),
      })
      .returning();
    user = createdUser;
  }

  if (!tgRows[0]) {
    const [createdTg] = await db
      .insert(schema.telegramSessions)
      .values({
        chatId,
        userId: user.id,
        activeSessionId: null,
        stateJson: { step: "idle" },
      })
      .returning();
    tgRows = [createdTg];
  }

  return { chatId, user, tgSession: tgRows[0] };
}

async function updateTelegramSession(
  chatId: string,
  patch: { activeSessionId?: string | null; stateJson?: TelegramStateJson; userId?: string }
) {
  const db = getDb();
  await db
    .update(schema.telegramSessions)
    .set({
      ...(patch.activeSessionId !== undefined ? { activeSessionId: patch.activeSessionId } : {}),
      ...(patch.stateJson !== undefined ? { stateJson: patch.stateJson } : {}),
      ...(patch.userId !== undefined ? { userId: patch.userId } : {}),
      updatedAt: new Date(),
    })
    .where(eq(schema.telegramSessions.chatId, chatId));
}

function formatQuizMessage(
  session: typeof schema.trainingSessions.$inferSelect,
  turnNumber: number
): { text: string; optionIds: string[] } | null {
  const q = session.sessionPlanJson.quizQuestions?.[turnNumber - 1];
  if (!q) return null;
  const lines = [
    `📝 Вопрос ${turnNumber}/${session.totalTurns} · ${q.topic}`,
    "",
    q.question,
    "",
    ...q.options.map((o, idx) => `${String.fromCharCode(65 + idx)}) ${o.label}`),
  ];
  return { text: lines.join("\n"), optionIds: q.options.map((o) => o.id) };
}

async function handleResumeGapStart(ctx: Context, chatId: string, code: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.resumeGapLinks)
    .where(eq(schema.resumeGapLinks.code, code.toLowerCase()))
    .limit(1);

  const gap = rows[0];
  if (!gap) {
    await ctx.reply("Персональная ссылка не найдена или устарела. Выберите направление в меню:", {
      reply_markup: mainMenuKeyboard(),
    });
    return;
  }

  await updateTelegramSession(chatId, {
    stateJson: { step: "idle", resumeGapCode: gap.code },
  });

  const skillsList = gap.missingSkills.map((s, i) => `${i + 1}. ${s}`).join("\n");
  await ctx.reply(
    truncateTelegram(
      `🎯 Персональная тренировка по пробелам резюме\n\n` +
        `Должность: ${gap.position}\n` +
        `Совпадение с вакансией: ${gap.matchPercent}%\n\n` +
        `Недостающие навыки:\n${skillsList}\n\n` +
        `Выберите конкретный навык кнопкой ниже или запустите комплексную тренировку по всем пробелам:`
    ),
    { reply_markup: resumeGapKeyboard(gap.code, gap.missingSkills) }
  );
}

async function sendTrainingAnswerFeedback(
  ctx: Context,
  chatId: string,
  user: typeof schema.users.$inferSelect,
  sessionId: string,
  answerText: string,
  inputMode: "text" | "voice" | "quiz_choice",
  selectedOptionId?: string
) {
  const res = await respondToSession(user, sessionId, {
    answer: answerText,
    inputMode,
    selectedOptionId,
  });

  const evalData = res.evaluation;
  const parts: string[] = [];

  if (evalData) {
    parts.push(`📊 Оценка шага: ${evalData.score}/100`);
    if (evalData.methodologyCheckJson && evalData.methodologyCheckJson.length > 0) {
      const checks = evalData.methodologyCheckJson
        .map((c) => `${c.status === "done" ? "✅" : c.status === "partial" ? "🟡" : "❌"} ${c.step}`)
        .join("\n");
      parts.push(`\nПроверка методики:\n${checks}`);
    }
    if (evalData.strengthsJson.length > 0) {
      parts.push(`\n✅ Сильные стороны:\n• ${evalData.strengthsJson.slice(0, 2).join("\n• ")}`);
    }
    if (evalData.weaknessesJson.length > 0) {
      parts.push(`\n⚠️ Что улучшить:\n• ${evalData.weaknessesJson.slice(0, 2).join("\n• ")}`);
    }
    parts.push(`\n✨ Улучшенный вариант:\n${evalData.improvedAnswer.slice(0, 700)}`);
  }

  if (res.completed && res.summary) {
    await updateTelegramSession(chatId, { activeSessionId: null, stateJson: { step: "idle" } });
    const summaryText =
      `${parts.join("\n")}\n\n` +
      `🏁 Тренировка завершена!\n` +
      `Итоговый балл: ${res.summary.overallScore}/100\n` +
      `${res.summary.verdict}\n\n` +
      `Рекомендации:\n• ${res.summary.recommendations.slice(0, 3).join("\n• ")}`;

    await ctx.reply(truncateTelegram(summaryText), {
      reply_markup: summaryKeyboard(sessionId, getAppPublicUrl()),
    });
    return;
  }

  if (parts.length > 0) {
    await ctx.reply(truncateTelegram(parts.join("\n")));
  }

  if (res.session.format === "quiz") {
    const qFormatted = formatQuizMessage(res.session, res.session.currentTurn);
    if (qFormatted) {
      await ctx.reply(truncateTelegram(qFormatted.text), {
        reply_markup: activeSessionKeyboard(qFormatted.optionIds),
      });
      return;
    }
  }

  if (res.nextMessage) {
    await ctx.reply(
      truncateTelegram(
        `Шаг ${res.session.currentTurn}/${res.session.totalTurns}:\n\n${res.nextMessage.content}\n\nОтветьте текстом или голосовым сообщением.`
      ),
      { reply_markup: activeSessionKeyboard() }
    );
  }
}

export function createTelegramBot(token: string): Bot {
  const bot = new Bot(token);

  bot.catch((err) => {
    console.error("[TelegramBot] Unhandled error:", err.error);
  });

  // Only technical entry point: /start (supports deep-link /start gap_<code>)
  bot.command("start", async (ctx) => {
    if (!isDatabaseConfigured()) {
      await ctx.reply("Сервис CALIBR пока не подключён к базе данных (DATABASE_URL).");
      return;
    }

    const { chatId } = await resolveTelegramContext(ctx);
    const payload = ctx.match?.trim() || "";

    if (payload.startsWith("gap_")) {
      const code = payload.slice(4).trim();
      if (code) {
        await handleResumeGapStart(ctx, chatId, code);
        return;
      }
    }

    await updateTelegramSession(chatId, { stateJson: { step: "idle" } });
    await ctx.reply(
      "Добро пожаловать в CALIBR — AI-тренажёр продаж, маркетинга и собеседований.\n\n" +
        "Управление полностью через кнопки ниже (текстовые команды не нужны). Отвечать на задания можно текстом или голосом.",
      { reply_markup: mainMenuKeyboard() }
    );
  });

  // Inline button callback router
  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    await ctx.answerCallbackQuery().catch(() => {});

    if (!isDatabaseConfigured()) {
      await ctx.reply("База данных не настроена.");
      return;
    }

    const { chatId, user, tgSession } = await resolveTelegramContext(ctx);

    try {
      if (data === "menu:home") {
        await updateTelegramSession(chatId, { stateJson: { step: "idle" } });
        await ctx.reply("Выберите направление тренировки:", { reply_markup: mainMenuKeyboard() });
        return;
      }

      if (data === "menu:sales") {
        await updateTelegramSession(chatId, { stateJson: { step: "choosing_sales_methodology", track: "sales" } });
        await ctx.reply("Выберите одну из 12 методик продаж и маркетинга:", {
          reply_markup: salesMethodologiesKeyboard(),
        });
        return;
      }

      if (data.startsWith("sales:m:")) {
        const code = data.slice("sales:m:".length) as MethodologyCode;
        const meth = METHODOLOGY_MAP[code];
        await updateTelegramSession(chatId, {
          stateJson: { step: "choosing_sales_format", track: "sales", methodology: code },
        });
        await ctx.reply(
          `Методика ${code} (${meth?.formula || ""})\n\nВыберите формат тренировки:`,
          { reply_markup: salesFormatsKeyboard(code) }
        );
        return;
      }

      if (data.startsWith("sales:start:")) {
        const [, , code, format] = data.split(":");
        await ctx.reply("⏳ AI готовит сценарий и первую реплику клиента...");
        const started = await createTrainingSession(user, {
          track: "sales",
          methodology: code,
          format,
          clientPersona: "skeptical",
          difficulty: "adaptive",
          channel: "telegram",
          totalTurns: 4,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: { step: "in_session", track: "sales", methodology: code, format },
        });
        await ctx.reply(
          truncateTelegram(
            `💼 ${started.session.sessionPlanJson.title}\n` +
              `Методика: ${code} · Уровень: ${started.session.difficulty}\n\n` +
              `${started.messages[0]?.content}\n\nОтветьте текстом или голосовым сообщением:`
          ),
          { reply_markup: activeSessionKeyboard() }
        );
        return;
      }

      if (data === "menu:interview") {
        await updateTelegramSession(chatId, { stateJson: { step: "choosing_interview_domain", track: "interview" } });
        await ctx.reply("Выберите профессиональное направление для собеседования:", {
          reply_markup: interviewDomainsKeyboard(),
        });
        return;
      }

      if (data.startsWith("int:d:")) {
        const domainId = data.slice("int:d:".length);
        const domain = INTERVIEW_DOMAINS.find((d) => d.id === domainId) ?? INTERVIEW_DOMAINS[0];
        await updateTelegramSession(chatId, {
          stateJson: { step: "choosing_interview_format", track: "interview", domain: domain.label },
        });
        await ctx.reply(`Направление: ${domain.label}\n\nВыберите формат собеседования:`, {
          reply_markup: interviewFormatsKeyboard(domain.id),
        });
        return;
      }

      if (data.startsWith("int:start:")) {
        const [, , domainId, format] = data.split(":");
        const domain = INTERVIEW_DOMAINS.find((d) => d.id === domainId) ?? INTERVIEW_DOMAINS[0];
        await ctx.reply("⏳ AI формирует собеседование...");
        const started = await createTrainingSession(user, {
          track: "interview",
          format,
          domain: domain.label,
          specialization: domain.specializations[0],
          difficulty: "adaptive",
          channel: "telegram",
          totalTurns: format === "quiz" ? 4 : 4,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: { step: "in_session", track: "interview", domain: domain.label, format },
        });

        if (format === "quiz") {
          const qFormatted = formatQuizMessage(started.session, 1);
          if (qFormatted) {
            await ctx.reply(truncateTelegram(qFormatted.text), {
              reply_markup: activeSessionKeyboard(qFormatted.optionIds),
            });
            return;
          }
        }

        await ctx.reply(
          truncateTelegram(
            `🎯 ${started.session.sessionPlanJson.title}\n` +
              `Уровень: ${started.session.difficulty}\n\n` +
              `${started.messages[0]?.content}\n\nОтветьте текстом или голосовым сообщением:`
          ),
          { reply_markup: activeSessionKeyboard() }
        );
        return;
      }

      if (data === "menu:custom") {
        await updateTelegramSession(chatId, { stateJson: { step: "awaiting_custom_topic" } });
        await ctx.reply(
          "✍️ Напишите (или надиктуйте голосом) вашу тему, продукт, вакансию или навык, который хотите потренировать.\n\n" +
            "Например: «Продажа облачной CRM стоматологии по PAS» или «Собеседование Senior Backend на PostgreSQL»."
        );
        return;
      }

      if (data === "menu:mistakes") {
        const db = getDb();
        const openMistakes = await db
          .select()
          .from(schema.mistakeItems)
          .where(eq(schema.mistakeItems.userId, user.id))
          .orderBy(desc(schema.mistakeItems.updatedAt))
          .limit(5);
        const active = openMistakes.filter((m) => m.status !== "mastered");
        if (active.length === 0) {
          await ctx.reply("🧩 У вас пока нет открытых слабых тем (< 70). Выберите тренировку в меню:", {
            reply_markup: mainMenuKeyboard(),
          });
          return;
        }
        const first = active[0];
        await ctx.reply(`⏳ Запускаю работу над ошибкой: ${first.topicLabel}...`);
        const started = await createTrainingSession(user, {
          track: first.track as "sales" | "interview",
          format: first.format,
          methodology: first.methodology ?? undefined,
          clientPersona: first.persona ?? undefined,
          specialization: first.specialization ?? undefined,
          difficulty: "adaptive",
          channel: "telegram",
          totalTurns: 3,
          customContext: `Повторение слабой темы: ${first.topicLabel}. Прошлый балл: ${first.lastScore}/100.`,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: { step: "in_session", track: first.track as "sales" | "interview" },
        });
        await ctx.reply(truncateTelegram(`🧩 Работа над ошибками\n\n${started.messages[0]?.content}`), {
          reply_markup: activeSessionKeyboard(),
        });
        return;
      }

      if (data === "menu:stats") {
        const db = getDb();
        const sessions = await db
          .select()
          .from(schema.trainingSessions)
          .where(eq(schema.trainingSessions.userId, user.id))
          .orderBy(desc(schema.trainingSessions.startedAt))
          .limit(30);
        const completed = sessions.filter((s) => typeof s.overallScore === "number");
        const avg =
          completed.length > 0
            ? Math.round(completed.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / completed.length)
            : 0;
        await ctx.reply(
          `📊 Ваш прогресс в CALIBR\n\n` +
            `• Завершено тренировок: ${completed.length}\n` +
            `• Средний балл: ${completed.length > 0 ? `${avg}/100` : "нет данных"}\n` +
            `• Адаптивный уровень (Продажи): ${user.adaptiveSalesLevel.toUpperCase()}\n` +
            `• Адаптивный уровень (Интервью): ${user.adaptiveInterviewLevel.toUpperCase()}`,
          { reply_markup: mainMenuKeyboard() }
        );
        return;
      }

      if (data === "menu:link") {
        await updateTelegramSession(chatId, { stateJson: { step: "awaiting_link_code" } });
        await ctx.reply(
          "🔗 Отправьте одноразовый код привязки из Личного кабинета CALIBR (формат LINK-XXXXXX), чтобы объединить историю Web и Telegram."
        );
        return;
      }

      if (data.startsWith("gap:all:") || data.startsWith("gap:skill:")) {
        const parts = data.split(":");
        const code = parts[2];
        const db = getDb();
        const gapRows = await db
          .select()
          .from(schema.resumeGapLinks)
          .where(eq(schema.resumeGapLinks.code, code))
          .limit(1);
        const gap = gapRows[0];
        if (!gap) {
          await ctx.reply("Ссылка не найдена.", { reply_markup: mainMenuKeyboard() });
          return;
        }
        const selectedSkill =
          parts[1] === "skill" ? gap.missingSkills[Number(parts[3])] || "__all__" : "__all__";

        await ctx.reply(
          `⏳ AI готовит тренировку по пробелу: ${selectedSkill === "__all__" ? "Все недостающие навыки" : selectedSkill}...`
        );
        const started = await createTrainingSession(user, {
          track: "interview",
          format: "interview_sim",
          specialization: gap.position,
          difficulty: "adaptive",
          channel: "telegram",
          resumeGapCode: gap.code,
          selectedGapSkill: selectedSkill,
          totalTurns: 4,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: {
            step: "in_session",
            track: "interview",
            resumeGapCode: gap.code,
            selectedGapSkill: selectedSkill,
          },
        });
        await ctx.reply(
          truncateTelegram(`🎯 ${started.session.sessionPlanJson.title}\n\n${started.messages[0]?.content}`),
          { reply_markup: activeSessionKeyboard() }
        );
        return;
      }

      // Active session inline buttons
      if (data === "sess:hint") {
        if (!tgSession.activeSessionId) {
          await ctx.reply("Сейчас нет активной тренировки.", { reply_markup: mainMenuKeyboard() });
          return;
        }
        const hint = await getSessionHint(user, tgSession.activeSessionId);
        await ctx.reply(`💡 Подсказка:\n${hint.hint}\n\nЧек-лист: ${hint.checklistTip}`, {
          reply_markup: activeSessionKeyboard(),
        });
        return;
      }

      if (data === "sess:next") {
        if (!tgSession.activeSessionId) {
          await ctx.reply("Сейчас нет активной тренировки.", { reply_markup: mainMenuKeyboard() });
          return;
        }
        await ctx.reply("➡️ Переходим к следующему вопросу...");
        await sendTrainingAnswerFeedback(
          ctx,
          chatId,
          user,
          tgSession.activeSessionId,
          "[Пользователь пропустил вопрос и запросил следующий]",
          "text"
        );
        return;
      }

      if (data === "sess:skill") {
        if (tgSession.stateJson.resumeGapCode) {
          await handleResumeGapStart(ctx, chatId, tgSession.stateJson.resumeGapCode);
          return;
        }
        if (tgSession.stateJson.track === "sales") {
          await ctx.reply("Выберите другую методику продаж:", { reply_markup: salesMethodologiesKeyboard() });
        } else {
          await ctx.reply("Выберите другое направление собеседования:", { reply_markup: interviewDomainsKeyboard() });
        }
        return;
      }

      if (data === "sess:finish") {
        if (!tgSession.activeSessionId) {
          await ctx.reply("Активной тренировки нет.", { reply_markup: mainMenuKeyboard() });
          return;
        }
        const sessionId = tgSession.activeSessionId;
        const finished = await finishTrainingSession(user, sessionId, false);
        await updateTelegramSession(chatId, { activeSessionId: null, stateJson: { step: "idle" } });
        const s = finished.summary;
        await ctx.reply(
          truncateTelegram(
            `🏁 Тренировка завершена!\n\n` +
              `Итоговая оценка: ${s.overallScore}/100\n` +
              `${s.verdict}\n\n` +
              `✅ Сильные стороны:\n• ${s.strengths.join("\n• ")}\n\n` +
              `⚠️ Зоны роста:\n• ${s.weaknesses.join("\n• ")}\n\n` +
              `🎯 Рекомендации:\n• ${s.recommendations.join("\n• ")}`
          ),
          { reply_markup: summaryKeyboard(sessionId, getAppPublicUrl()) }
        );
        return;
      }

      if (data.startsWith("quiz:")) {
        if (!tgSession.activeSessionId) {
          await ctx.reply("Активной сессии теста нет.", { reply_markup: mainMenuKeyboard() });
          return;
        }
        const optId = data.slice("quiz:".length);
        const detail = await getSessionForUser(user, tgSession.activeSessionId);
        const currentQ = detail.session.sessionPlanJson.quizQuestions?.[detail.session.currentTurn - 1];
        const chosenOpt = currentQ?.options.find((o) => o.id === optId);
        await sendTrainingAnswerFeedback(
          ctx,
          chatId,
          user,
          tgSession.activeSessionId,
          chosenOpt?.label || optId,
          "quiz_choice",
          optId
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Произошла ошибка при обработке действия.";
      await ctx.reply(`⚠️ ${msg}`, { reply_markup: mainMenuKeyboard() });
    }
  });

  // Text answers / custom topic / web-account linking
  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();
    if (!text || text.startsWith("/")) return;

    if (!isDatabaseConfigured()) {
      await ctx.reply("База данных не настроена.");
      return;
    }

    const { chatId, user, tgSession } = await resolveTelegramContext(ctx);

    try {
      if (tgSession.stateJson.step === "awaiting_link_code") {
        const db = getDb();
        const code = text.toUpperCase();
        const found = await db
          .select()
          .from(schema.users)
          .where(eq(schema.users.telegramLinkCode, code))
          .limit(1);

        if (!found[0]) {
          await ctx.reply("Код не найден. Проверьте код в Личном кабинете CALIBR и попробуйте снова.", {
            reply_markup: mainMenuKeyboard(),
          });
          return;
        }

        const webUser = found[0];
        await db
          .update(schema.users)
          .set({ telegramChatId: chatId, telegramUsername: ctx.from?.username || null, updatedAt: new Date() })
          .where(eq(schema.users.id, webUser.id));

        await updateTelegramSession(chatId, { userId: webUser.id, stateJson: { step: "idle" } });
        await ctx.reply(`✅ Веб-профиль «${webUser.name}» успешно привязан! Вся история теперь общая.`, {
          reply_markup: mainMenuKeyboard(),
        });
        return;
      }

      if (tgSession.stateJson.step === "awaiting_custom_topic") {
        await ctx.reply("⏳ AI готовит персональную тренировку по вашей теме...");
        const lower = text.toLowerCase();
        const isSales =
          lower.includes("продаж") ||
          lower.includes("маркет") ||
          lower.includes("клиент") ||
          lower.includes("pas") ||
          lower.includes("aida") ||
          lower.includes("оффер");

        const started = await createTrainingSession(user, {
          track: isSales ? "sales" : "interview",
          format: isSales ? "client_sim" : "interview_sim",
          methodology: isSales ? "PAS" : undefined,
          clientPersona: isSales ? "skeptical" : undefined,
          specialization: !isSales ? text.slice(0, 120) : undefined,
          difficulty: "adaptive",
          channel: "telegram",
          customContext: `Собственная тема пользователя из Telegram: ${text}`,
          totalTurns: 4,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: { step: "in_session", track: isSales ? "sales" : "interview" },
        });
        await ctx.reply(
          truncateTelegram(`✍️ ${started.session.sessionPlanJson.title}\n\n${started.messages[0]?.content}`),
          { reply_markup: activeSessionKeyboard() }
        );
        return;
      }

      if (tgSession.activeSessionId) {
        await ctx.reply("⏳ Оцениваю ответ по 100-балльной шкале...");
        await sendTrainingAnswerFeedback(ctx, chatId, user, tgSession.activeSessionId, text, "text");
        return;
      }

      await ctx.reply("Используйте кнопки меню ниже, чтобы выбрать тренировку:", {
        reply_markup: mainMenuKeyboard(),
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Не удалось обработать сообщение.";
      await ctx.reply(`⚠️ ${msg}`, { reply_markup: mainMenuKeyboard() });
    }
  });

  // Voice answers in Telegram (transcribed via Groq Whisper / Gemini Audio)
  bot.on("message:voice", async (ctx) => {
    if (!isDatabaseConfigured()) {
      await ctx.reply("База данных не настроена.");
      return;
    }

    const { chatId, user, tgSession } = await resolveTelegramContext(ctx);
    if (!tgSession.activeSessionId && tgSession.stateJson.step !== "awaiting_custom_topic") {
      await ctx.reply("Сначала выберите тренировку кнопкой ниже, а затем отправляйте голосовые ответы:", {
        reply_markup: mainMenuKeyboard(),
      });
      return;
    }

    try {
      await ctx.reply("🎙️ Распознаю голосовое сообщение...");
      const file = await ctx.getFile();
      if (!file.file_path) {
        throw new Error("Telegram не вернул путь к голосовому файлу.");
      }

      const fileUrl = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
      const res = await fetch(fileUrl);
      if (!res.ok) {
        throw new Error("Не удалось скачать голосовое сообщение из Telegram.");
      }
      const audioBuffer = Buffer.from(await res.arrayBuffer());
      const stt = await transcribeAudioBuffer({
        audioBuffer,
        filename: "voice.ogg",
        mimeType: "audio/ogg",
        language: user.speechLang || "ru-RU",
      });

      await ctx.reply(`📝 Распознано: «${stt.text}»`);

      if (tgSession.activeSessionId) {
        await sendTrainingAnswerFeedback(ctx, chatId, user, tgSession.activeSessionId, stt.text, "voice");
      } else if (tgSession.stateJson.step === "awaiting_custom_topic") {
        const started = await createTrainingSession(user, {
          track: "interview",
          format: "interview_sim",
          specialization: stt.text.slice(0, 120),
          difficulty: "adaptive",
          channel: "telegram",
          customContext: `Голосовая тема пользователя: ${stt.text}`,
          totalTurns: 4,
        });
        await updateTelegramSession(chatId, {
          activeSessionId: started.session.id,
          stateJson: { step: "in_session", track: "interview" },
        });
        await ctx.reply(truncateTelegram(`🎯 ${started.session.sessionPlanJson.title}\n\n${started.messages[0]?.content}`), {
          reply_markup: activeSessionKeyboard(),
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Не удалось распознать голосовое сообщение.";
      await ctx.reply(`⚠️ ${msg}`, { reply_markup: activeSessionKeyboard() });
    }
  });

  return bot;
}
