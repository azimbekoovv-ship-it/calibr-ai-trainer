import { InlineKeyboard } from "grammy";
import { METHODOLOGIES, SALES_FORMATS } from "@/data/methodologies";
import { INTERVIEW_DOMAINS, INTERVIEW_FORMATS } from "@/data/interview-domains";

export function mainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("💼 Продажи (12 методик)", "menu:sales")
    .text("🎯 Собеседования", "menu:interview")
    .row()
    .text("✍️ Своя тема", "menu:custom")
    .text("🧩 Работа над ошибками", "menu:mistakes")
    .row()
    .text("📊 Мой прогресс", "menu:stats")
    .text("🔗 Привязать веб-профиль", "menu:link");
}

export function salesMethodologiesKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  METHODOLOGIES.forEach((m, idx) => {
    kb.text(m.code, `sales:m:${m.code}`);
    if ((idx + 1) % 3 === 0) kb.row();
  });
  kb.text("← Главное меню", "menu:home");
  return kb;
}

export function salesFormatsKeyboard(methodologyCode: string): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const fmt of SALES_FORMATS) {
    kb.text(fmt.label, `sales:start:${methodologyCode}:${fmt.id}`).row();
  }
  kb.text("← К 12 методикам", "menu:sales").text("🏠 Меню", "menu:home");
  return kb;
}

export function interviewDomainsKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const domain of INTERVIEW_DOMAINS) {
    kb.text(domain.label, `int:d:${domain.id}`).row();
  }
  kb.text("← Главное меню", "menu:home");
  return kb;
}

export function interviewFormatsKeyboard(domainId: string): InlineKeyboard {
  const kb = new InlineKeyboard();
  for (const fmt of INTERVIEW_FORMATS) {
    kb.text(`${fmt.label}`, `int:start:${domainId}:${fmt.id}`).row();
  }
  kb.text("← К направлениям", "menu:interview").text("🏠 Меню", "menu:home");
  return kb;
}

export function activeSessionKeyboard(quizOptionIds?: string[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (quizOptionIds && quizOptionIds.length > 0) {
    quizOptionIds.forEach((optId, idx) => {
      const letter = String.fromCharCode(65 + idx);
      kb.text(`Вариант ${letter}`, `quiz:${optId}`);
      if (idx % 2 === 1) kb.row();
    });
    if (quizOptionIds.length % 2 === 1) kb.row();
  }
  kb.text("💡 Подсказка", "sess:hint")
    .text("➡️ Следующий вопрос", "sess:next")
    .row()
    .text("🎯 Выбрать навык", "sess:skill")
    .text("🏁 Завершить с итогами", "sess:finish");
  return kb;
}

export function resumeGapKeyboard(code: string, missingSkills: string[]): InlineKeyboard {
  const kb = new InlineKeyboard();
  kb.text("🚀 Тренировка по всем пробелам", `gap:all:${code}`).row();
  missingSkills.slice(0, 8).forEach((skill, idx) => {
    const label = skill.length > 34 ? `${skill.slice(0, 31)}...` : skill;
    kb.text(`🎯 ${label}`, `gap:skill:${code}:${idx}`).row();
  });
  kb.text("🏠 Главное меню", "menu:home");
  return kb;
}

export function summaryKeyboard(sessionId: string, appUrl?: string): InlineKeyboard {
  const kb = new InlineKeyboard();
  if (appUrl && appUrl.startsWith("https://")) {
    kb.url("🌐 Полный отчёт в веб-тренажёре", `${appUrl.replace(/\/+$/, "")}/history/${sessionId}`).row();
  }
  kb.text("🎯 Новая тренировка", "menu:home").text("📊 Мой прогресс", "menu:stats");
  return kb;
}
