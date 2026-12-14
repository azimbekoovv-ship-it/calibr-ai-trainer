import {
  METHODOLOGY_MAP,
  CLIENT_PERSONAS,
  SALES_FORMATS,
  type MethodologyCode,
  type ClientPersona,
  type SalesFormat,
} from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import type { VacancyContextJson } from "@/db/schema";

const BASE_COACH_RULES = `Ты — строгий, объективный и практичный AI-тренер платформы CALIBR.
Пиши на грамотном русском языке (технические термины и названия методик можно сохранять на английском).
Оценивай ответы ЧЕСТНО и ОБЪЕКТИВНО по 100-балльной шкале:
- 0–35: бессвязный, пустой, слишком короткий или уклоняющийся от сути ответ;
- 36–59: поверхностные общие фразы, пропущена структура/методика, нет конкретики;
- 60–79: рабочая база, но не хватает цифр, глубины, компромиссов или части шагов;
- 80–92: сильный, структурированный, убедительный профессиональный ответ;
- 93–100: эталонный ответ уровня эксперта.
Никогда не льсти пользователю и не завышай оценки за короткие отписки.`;

export function buildSessionStartPrompt(params: {
  track: "sales" | "interview";
  format: string;
  difficulty: string;
  totalTurns: number;
  methodology?: string;
  industry?: string;
  clientPersona?: string;
  customContext?: string;
  domain?: string;
  specialization?: string;
  vacancyContext?: VacancyContextJson | null;
  focusSkills?: string[];
}): { systemInstruction: string; userPrompt: string } {
  if (params.track === "sales") {
    const code = (params.methodology && params.methodology in METHODOLOGY_MAP
      ? params.methodology
      : "PAS") as MethodologyCode;
    const meth = METHODOLOGY_MAP[code];
    const personaObj =
      CLIENT_PERSONAS.find((p) => p.id === (params.clientPersona as ClientPersona)) ?? CLIENT_PERSONAS[0];
    const fmtObj = SALES_FORMATS.find((f) => f.id === (params.format as SalesFormat)) ?? SALES_FORMATS[0];

    return {
      systemInstruction: `${BASE_COACH_RULES}\nТы создаёшь реалистичную тренировку по продажам и маркетингу.`,
      userPrompt: `Сгенерируй старт тренировочной сессии продаж и маркетинга.
Параметры:
- Методика: ${meth.code} (${meth.formula})
- Этапы методики: ${meth.steps.map((s) => `${s.name} (${s.ruName})`).join(", ")}
- Формат: ${fmtObj.label} (${params.format})
- Характер клиента: ${personaObj.label} — ${personaObj.traits}
- Сфера бизнеса: ${params.industry || "B2B SaaS"}
- Уровень сложности: ${params.difficulty}
${params.customContext ? `- Пользовательский сценарий (продукт / ЦА / боли):\n${params.customContext}` : ""}

Верни JSON строго по схеме:
{
  "title": "Краткое ёмкое название тренировки",
  "contextSummary": "2–3 предложения вводного контекста (кто клиент, продукт, средний чек, цель пользователя)",
  "openingPrompt": "Первая живая реплика клиента (для client_sim/objections/presentation) ИЛИ конкретное ТЗ (для copywriting), на которое пользователь должен ответить прямо сейчас, применяя методику ${meth.code}.",
  "focusSkills": ["${meth.code}", "${fmtObj.label}", "${personaObj.label}"]
}`,
    };
  }

  const fmtObj = INTERVIEW_FORMATS.find((f) => f.id === (params.format as InterviewFormat)) ?? INTERVIEW_FORMATS[0];
  const vacancyBlock = params.vacancyContext
    ? `\nКонтекст целевой вакансии:\n- Должность: ${params.vacancyContext.position} (${params.vacancyContext.grade})\n- Обязательные навыки: ${params.vacancyContext.mustHave.join(", ")}\n- План проверки: ${params.vacancyContext.questionPlan.join(" | ")}`
    : "";
  const focusBlock =
    params.focusSkills && params.focusSkills.length > 0
      ? `\nПриоритетные пробелы/навыки для проверки: ${params.focusSkills.join(", ")}`
      : "";

  const extraFormatSchema =
    params.format === "quiz"
      ? `ОБЯЗАТЕЛЬНО включи поле "quizQuestions" — массив ровно из ${params.totalTurns} сложных профессиональных вопросов с 4 вариантами (id: "a", "b", "c", "d"), "correctOptionId" и подробным "explanation" для КАЖДОГО из 4 вариантов.`
      : params.format === "bug_fix"
        ? `ОБЯЗАТЕЛЬНО включи поле "bugFixTasks" — массив из ${Math.min(params.totalTurns, 3)} практических заданий на поиск и исправление ошибок (реалистичный фрагмент кода, SQL, архитектуры или расчёта метрик с 3–4 нетривиальными ошибками). Каждое задание: { "title", "language", "context", "code", "expectedIssues": ["..."] }.`
        : "";

  return {
    systemInstruction: `${BASE_COACH_RULES}\nТы — опытный нанимающий руководитель и технический/профильный интервьюер.`,
    userPrompt: `Сгенерируй старт тренировочного собеседования.
Параметры:
- Направление: ${params.domain || "IT и разработка"}
- Специализация: ${params.specialization || "Middle/Senior Specialist"}
- Грейд (сложность): ${params.difficulty}
- Формат: ${fmtObj.label} (${params.format})
- Число шагов: ${params.totalTurns}${vacancyBlock}${focusBlock}
${params.customContext ? `\nДополнительный контекст сценария:\n${params.customContext}` : ""}

${extraFormatSchema}

Верни JSON строго по схеме:
{
  "title": "Название собеседования",
  "contextSummary": "2–3 предложения: роль, контекст компании и критерии оценки",
  "openingPrompt": "Первый предметный вопрос интервьюера / описание кейса / вводная к заданию",
  "focusSkills": ["3–5 ключевых компетенций"]${params.format === "quiz" ? ',\n  "quizQuestions": [...]' : ""}${params.format === "bug_fix" ? ',\n  "bugFixTasks": [...]' : ""}
}`,
  };
}

export function buildTurnEvaluationPrompt(params: {
  track: "sales" | "interview";
  format: string;
  difficulty: string;
  currentTurn: number;
  totalTurns: number;
  methodology?: string;
  clientPersona?: string;
  specialization?: string;
  contextSummary: string;
  history: Array<{ role: string; content: string }>;
  userAnswer: string;
}): { systemInstruction: string; userPrompt: string } {
  const isFinalTurn = params.currentTurn >= params.totalTurns;
  const transcript = params.history
    .map((m) => `${m.role === "assistant" ? "AI" : "Пользователь"}: ${m.content}`)
    .join("\n\n");

  if (params.track === "sales") {
    const code = (params.methodology && params.methodology in METHODOLOGY_MAP
      ? params.methodology
      : "PAS") as MethodologyCode;
    const meth = METHODOLOGY_MAP[code];
    const personaObj =
      CLIENT_PERSONAS.find((p) => p.id === (params.clientPersona as ClientPersona)) ?? CLIENT_PERSONAS[0];

    return {
      systemInstruction: `${BASE_COACH_RULES}\nТы одновременно оцениваешь ответ пользователя по продажам и продолжаешь роль клиента (${personaObj.label}) с сохранением всего контекста диалога.`,
      userPrompt: `Контекст сессии: ${params.contextSummary}
Методика: ${meth.code} (${meth.formula})
Проверяемые этапы методики:
${meth.steps.map((s) => `- ${s.name} (${s.ruName}): ${s.checkHint}`).join("\n")}
Формат: ${params.format} | Характер клиента: ${personaObj.label} (${personaObj.traits}) | Сложность: ${params.difficulty}
Шаг: ${params.currentTurn} из ${params.totalTurns}

История диалога:
${transcript}

Новый ответ пользователя (шаг ${params.currentTurn}):
"""
${params.userAnswer}
"""

Оцени ответ СТРОГО по 4 критериям (сумма maxScore = 100, score = сумма баллов критериев):
1. "Соблюдение методики ${meth.code}" (maxScore: 30)
2. "Убедительность и конкретика" (maxScore: 25)
3. "Работа с характером клиента" (maxScore: 25)
4. "Структура и призыв к действию" (maxScore: 20)

Верни JSON:
{
  "score": 0..100,
  "criteria": [
    { "name": "...", "score": 0..30, "maxScore": 30, "comment": "..." },
    { "name": "...", "score": 0..25, "maxScore": 25, "comment": "..." },
    { "name": "...", "score": 0..25, "maxScore": 25, "comment": "..." },
    { "name": "...", "score": 0..20, "maxScore": 20, "comment": "..." }
  ],
  "methodologyCheck": [
    { "step": "Название этапа", "status": "done" | "partial" | "missed", "comment": "Конкретный разбор" }
  ],
  "strengths": ["2–3 сильные стороны"],
  "weaknesses": ["2–3 конкретных недочёта"],
  "recommendations": ["2–3 прикладных совета"],
  "improvedAnswer": "Полностью переписанный эталонный ответ пользователя на 95+/100 по методике ${meth.code}",
  "weakTopicLabel": "Короткое название слабой темы, если score < 70 (например: '${meth.code}: аргументация цены')",
  "followUpMessage": ${
    isFinalTurn
      ? '""'
      : `"Следующая реалистичная реплика клиента (${personaObj.label}), напрямую реагирующая на слова пользователя и углубляющая переговоры"`
  }
}`,
    };
  }

  return {
    systemInstruction: `${BASE_COACH_RULES}\nТы — строгий интервьюер по специализации «${params.specialization || "Специалист"}» (уровень ${params.difficulty}). Ты помнишь всю историю интервью и задаёшь точные уточняющие вопросы (follow-ups), проверяющие глубину понимания.`,
    userPrompt: `Контекст интервью: ${params.contextSummary}
Формат: ${params.format} | Шаг: ${params.currentTurn} из ${params.totalTurns}

История интервью:
${transcript}

Новый ответ кандидата (шаг ${params.currentTurn}):
"""
${params.userAnswer}
"""

Оцени ответ СТРОГО по 4 критериям (сумма maxScore = 100, score = сумма баллов критериев):
1. "Профессиональная точность" (maxScore: 35)
2. "Глубина и компромиссы" (maxScore: 25)
3. "Структурность и полнота" (maxScore: 20)
4. "Соответствие грейду" (maxScore: 20)

Верни JSON:
{
  "score": 0..100,
  "criteria": [
    { "name": "Профессиональная точность", "score": 0..35, "maxScore": 35, "comment": "..." },
    { "name": "Глубина и компромиссы", "score": 0..25, "maxScore": 25, "comment": "..." },
    { "name": "Структурность и полнота", "score": 0..20, "maxScore": 20, "comment": "..." },
    { "name": "Соответствие грейду", "score": 0..20, "maxScore": 20, "comment": "..." }
  ],
  "strengths": ["2–3 сильные стороны"],
  "weaknesses": ["2–3 конкретных пробела"],
  "recommendations": ["2–3 конкретных совета"],
  "improvedAnswer": "Эталонный ответ кандидата уровня 95+/100",
  "weakTopicLabel": "Короткое название слабой темы, если score < 70",
  "followUpMessage": ${
    isFinalTurn
      ? '""'
      : `"Следующий вопрос интервьюера: в формате interview_sim — копай глубже в тезис кандидата уточняющим вопросом; в остальных форматах — задай следующее задание с ростом глубины"`
  }
}`,
  };
}

export function buildVacancyAnalysisPrompt(vacancyText: string) {
  return {
    systemInstruction: `${BASE_COACH_RULES}\nТы анализируешь описание вакансии и готовишь структурированную программу собеседования.`,
    userPrompt: `Проанализируй описание вакансии и извлеки требования:
"""
${vacancyText.slice(0, 8000)}
"""

Верни JSON:
{
  "position": "Точное название должности",
  "grade": "Junior | Middle | Senior | Lead",
  "mustHave": ["5–8 обязательных навыков и технологий"],
  "niceToHave": ["2–4 желательных навыка"],
  "interviewFocus": ["3–4 ключевые зоны проверки на интервью"],
  "questionPlan": ["4–5 конкретных тем/вопросов индивидуального интервью под эту вакансию"]
}`,
  };
}

export function buildHintPrompt(params: {
  track: "sales" | "interview";
  methodology?: string;
  lastPrompt: string;
  contextSummary: string;
}) {
  const meth =
    params.methodology && params.methodology in METHODOLOGY_MAP
      ? METHODOLOGY_MAP[params.methodology as MethodologyCode]
      : null;

  return {
    systemInstruction: `${BASE_COACH_RULES}\nДай короткую наводящую подсказку без написания готового ответа за пользователя.`,
    userPrompt: `Контекст: ${params.contextSummary}
${meth ? `Методика: ${meth.code} (${meth.formula})` : ""}
Текущий вопрос / реплика:
${params.lastPrompt}

Верни JSON:
{
  "hint": "2–3 предложения: с чего начать ответ, какой аргумент или цифру добавить",
  "checklistTip": "1 короткое правило проверки перед отправкой"
}`,
  };
}

export function buildSessionSummaryPrompt(params: {
  track: "sales" | "interview";
  title: string;
  difficulty: string;
  avgScore: number;
  turnSummaries: string;
}) {
  return {
    systemInstruction: `${BASE_COACH_RULES}\nТы формируешь итоговый аналитический отчёт по завершённой тренировке.`,
    userPrompt: `Тренировка: ${params.title} (${params.track}, сложность: ${params.difficulty})
Средний балл по шагам: ${params.avgScore}/100

Сводка по шагам:
${params.turnSummaries}

Верни JSON:
{
  "overallScore": ${params.avgScore},
  "verdict": "${
    params.track === "interview"
      ? "Итоговый вердикт интервьюера (Strong Hire / Lean Hire / No Hire) с 1–2 предложениями аргументации"
      : "Итоговая оценка готовности к реальным переговорам (1–2 предложения)"
  }",
  "strengths": ["2–4 подтверждённые сильные стороны"],
  "weaknesses": ["2–4 главные зоны роста"],
  "recommendations": ["3 конкретных действия на ближайшие тренировки"],
  "nextFocus": "Какую методику или тему лучше отработать следующей"
}`,
  };
}

export function buildLearningPlanPrompt(params: {
  goal: string;
  horizonDays: number;
  focusTrack: "sales" | "interview" | "mixed";
  weakTopics: string[];
  recentPerformance: string;
}) {
  const itemCount = params.horizonDays === 30 ? 8 : params.horizonDays === 14 ? 6 : 5;
  return {
    systemInstruction: `${BASE_COACH_RULES}\nТы создаёшь реалистичный персональный план тренировок в CALIBR.`,
    userPrompt: `Составь персональный план обучения на ${params.horizonDays} дней (${itemCount} конкретных тренировочных шагов).
Цель пользователя: ${params.goal}
Фокус: ${params.focusTrack}
Слабые темы и ошибки пользователя: ${params.weakTopics.length > 0 ? params.weakTopics.join("; ") : "пока не накоплены — начни с базовой диагностики"}
Последняя статистика: ${params.recentPerformance}

Допустимые методики продаж: PAS, AIDA, BAB, 4P, 4U, FAB, ACCA, PASTOR, QUEST, SLAP, STAR, HSO.
Допустимые форматы продаж: client_sim, objections, copywriting, presentation.
Допустимые характеры клиента: skeptical, aggressive, hesitant, interested.
Допустимые форматы собеседований: free_answer, quiz, interview_sim, case_study, bug_fix.

Верни JSON:
{
  "title": "Название плана обучения",
  "items": [
    {
      "id": "step-1",
      "day": 1,
      "title": "Конкретное название шага",
      "track": "sales" | "interview",
      "format": "client_sim | objections | copywriting | presentation | free_answer | quiz | interview_sim | case_study | bug_fix",
      "methodology": "PAS (только если track=sales)",
      "persona": "skeptical (только если track=sales)",
      "specialization": "Специализация (только если track=interview)",
      "difficulty": "junior | middle | senior | expert",
      "durationMin": 15,
      "reason": "Почему AI поставил именно этот шаг"
    }
  ]
}`,
  };
}
