import { and, asc, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import type { VacancyContextJson, SessionSummaryJson } from "@/db/schema";
import { generateStructuredWithFallback } from "@/lib/ai/router";
import {
  hintResponseSchema,
  sessionStartSchema,
  sessionSummarySchema,
  turnEvaluationSchema,
  vacancyAnalysisSchema,
} from "@/lib/ai/schemas";
import {
  buildHintPrompt,
  buildSessionStartPrompt,
  buildSessionSummaryPrompt,
  buildTurnEvaluationPrompt,
  buildVacancyAnalysisPrompt,
} from "@/lib/ai/prompts";
import { SALES_FORMATS, type SalesFormat } from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";

const DIFFICULTY_LADDER = ["junior", "middle", "senior", "expert"] as const;
type ConcreteDifficulty = (typeof DIFFICULTY_LADDER)[number];

function normalizeDifficulty(value: string | undefined, fallback: ConcreteDifficulty = "middle"): ConcreteDifficulty {
  if (value === "junior" || value === "middle" || value === "senior" || value === "expert") {
    return value;
  }
  return fallback;
}

export class TrainingServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "TrainingServiceError";
    this.status = status;
  }
}

export async function analyzeVacancyText(vacancyText: string) {
  const prompt = buildVacancyAnalysisPrompt(vacancyText);
  const res = await generateStructuredWithFallback({
    schema: vacancyAnalysisSchema,
    systemInstruction: prompt.systemInstruction,
    userPrompt: prompt.userPrompt,
    maxOutputTokens: 1600,
  });
  return {
    analysis: { ...res.data, rawText: vacancyText } as VacancyContextJson,
    provider: res.provider,
    model: res.model,
  };
}

export interface CreateSessionInput {
  track: "sales" | "interview";
  format: string;
  difficulty: "adaptive" | "junior" | "middle" | "senior" | "expert";
  channel?: "web" | "telegram";
  methodology?: string;
  domain?: string;
  specialization?: string;
  clientPersona?: string;
  isExam?: boolean;
  examMinutes?: number;
  scenarioId?: string;
  resumeGapCode?: string;
  selectedGapSkill?: string;
  customContext?: string;
  vacancyContext?: VacancyContextJson | null;
  vacancyText?: string;
  totalTurns?: number;
}

export async function createTrainingSession(
  user: typeof schema.users.$inferSelect,
  input: CreateSessionInput
) {
  const db = getDb();

  const isAdaptive = input.difficulty === "adaptive";
  const resolvedDifficulty: ConcreteDifficulty = isAdaptive
    ? normalizeDifficulty(
        input.track === "sales" ? user.adaptiveSalesLevel : user.adaptiveInterviewLevel,
        "middle"
      )
    : normalizeDifficulty(input.difficulty, "middle");

  let customContext = input.customContext?.trim() || "";
  let methodology = input.methodology;
  let clientPersona = input.clientPersona;
  let domain = input.domain;
  let specialization = input.specialization;
  let vacancyContext: VacancyContextJson | null = input.vacancyContext ?? null;
  let focusSkills: string[] | undefined;

  // Hydrate from custom scenario if provided
  if (input.scenarioId) {
    const rows = await db
      .select()
      .from(schema.customScenarios)
      .where(and(eq(schema.customScenarios.id, input.scenarioId), eq(schema.customScenarios.userId, user.id)))
      .limit(1);

    const sc = rows[0];
    if (sc) {
      const cfg = sc.configJson;
      if (sc.track === "sales") {
        methodology = methodology || cfg.methodology;
        clientPersona = clientPersona || cfg.clientPersona;
        domain = domain || cfg.industry;
        customContext = [
          `Сценарий: ${sc.title}`,
          sc.description ? `Контекст: ${sc.description}` : "",
          cfg.product ? `Продукт/услуга: ${cfg.product}` : "",
          cfg.targetAudience ? `Целевая аудитория: ${cfg.targetAudience}` : "",
          cfg.painPoints ? `Боли и УТП: ${cfg.painPoints}` : "",
          customContext,
        ]
          .filter(Boolean)
          .join("\n");
      } else {
        specialization = specialization || cfg.role || sc.title;
        domain = domain || cfg.domain;
        customContext = [
          `Сценарий: ${sc.title}`,
          sc.description ? `Контекст: ${sc.description}` : "",
          cfg.stack ? `Стек и навыки: ${cfg.stack}` : "",
          customContext,
        ]
          .filter(Boolean)
          .join("\n");
      }
    }
  }

  // Hydrate from resume gap link if provided
  if (input.resumeGapCode) {
    const gapRows = await db
      .select()
      .from(schema.resumeGapLinks)
      .where(eq(schema.resumeGapLinks.code, input.resumeGapCode))
      .limit(1);

    const gap = gapRows[0];
    if (gap) {
      specialization = specialization || gap.position;
      domain = domain || "По пробелам резюме";
      focusSkills =
        input.selectedGapSkill && input.selectedGapSkill !== "__all__"
          ? [input.selectedGapSkill]
          : gap.missingSkills;
      vacancyContext = gap.aiAnalysisJson ?? {
        position: gap.position,
        grade: resolvedDifficulty,
        mustHave: gap.missingSkills,
        interviewFocus: focusSkills,
        questionPlan: focusSkills.map((s) => `Отработка пробела резюме: ${s}`),
        rawText: gap.vacancyDescription,
      };
      customContext = [
        `Кандидат пришёл из конструктора резюме. Совпадение с вакансией: ${gap.matchPercent}%.`,
        `Недостающие навыки: ${focusSkills.join(", ")}.`,
        `Описание вакансии: ${gap.vacancyDescription.slice(0, 2500)}`,
        customContext,
      ]
        .filter(Boolean)
        .join("\n");
    }
  }

  // Analyze raw vacancy text if passed directly without pre-analysis
  if (!vacancyContext && input.vacancyText && input.vacancyText.trim().length >= 20) {
    const analyzed = await analyzeVacancyText(input.vacancyText.trim());
    vacancyContext = analyzed.analysis;
    specialization = specialization || vacancyContext.position;
    domain = domain || "По вакансии";
  }

  const defaultTurns =
    input.track === "sales"
      ? (SALES_FORMATS.find((f) => f.id === (input.format as SalesFormat))?.turns ?? 4)
      : (INTERVIEW_FORMATS.find((f) => f.id === (input.format as InterviewFormat))?.turns ?? 5);
  const totalTurns = Math.min(8, Math.max(2, input.totalTurns ?? defaultTurns));

  const prompt = buildSessionStartPrompt({
    track: input.track,
    format: input.format,
    difficulty: resolvedDifficulty,
    totalTurns,
    methodology,
    industry: domain,
    clientPersona,
    customContext: customContext || undefined,
    domain,
    specialization,
    vacancyContext,
    focusSkills,
  });

  const aiResult = await generateStructuredWithFallback({
    schema: sessionStartSchema,
    systemInstruction: prompt.systemInstruction,
    userPrompt: prompt.userPrompt,
    maxOutputTokens: input.format === "quiz" || input.format === "bug_fix" ? 3600 : 1800,
  });

  const isExam = Boolean(input.isExam);
  const examMinutes = Math.min(60, Math.max(3, input.examMinutes ?? 12));
  const examDurationSec = isExam ? examMinutes * 60 : null;
  const examExpiresAt = isExam ? new Date(Date.now() + examMinutes * 60 * 1000) : null;

  const actualTotalTurns =
    input.format === "quiz" && aiResult.data.quizQuestions?.length
      ? aiResult.data.quizQuestions.length
      : input.format === "bug_fix" && aiResult.data.bugFixTasks?.length
        ? aiResult.data.bugFixTasks.length
        : totalTurns;

  const [session] = await db
    .insert(schema.trainingSessions)
    .values({
      userId: user.id,
      channel: input.channel ?? "web",
      track: input.track,
      format: input.format,
      methodology: input.track === "sales" ? methodology || "PAS" : null,
      domain: domain || null,
      specialization: specialization || null,
      clientPersona: input.track === "sales" ? clientPersona || "skeptical" : null,
      difficulty: resolvedDifficulty,
      isAdaptive,
      isExam,
      examDurationSec,
      examExpiresAt,
      scenarioId: input.scenarioId || null,
      resumeGapCode: input.resumeGapCode || null,
      vacancyContextJson: vacancyContext,
      sessionPlanJson: {
        title: aiResult.data.title,
        contextSummary: aiResult.data.contextSummary,
        focusSkills: aiResult.data.focusSkills ?? focusSkills,
        quizQuestions: aiResult.data.quizQuestions,
        bugFixTasks: aiResult.data.bugFixTasks,
      },
      status: "active",
      currentTurn: 1,
      totalTurns: actualTotalTurns,
    })
    .returning();

  const openingText =
    input.format === "bug_fix" && aiResult.data.bugFixTasks?.[0]
      ? `${aiResult.data.bugFixTasks[0].title}\n\n${aiResult.data.bugFixTasks[0].context}`
      : aiResult.data.openingPrompt;

  const [firstMessage] = await db
    .insert(schema.sessionMessages)
    .values({
      sessionId: session.id,
      turnNumber: 1,
      role: "assistant",
      inputMode: "text",
      content: openingText,
    })
    .returning();

  return {
    session,
    messages: [firstMessage],
    provider: aiResult.provider,
    model: aiResult.model,
  };
}

export async function getSessionForUser(user: typeof schema.users.$inferSelect, sessionId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.trainingSessions)
    .where(and(eq(schema.trainingSessions.id, sessionId), eq(schema.trainingSessions.userId, user.id)))
    .limit(1);

  let session = rows[0];
  if (!session) {
    throw new TrainingServiceError("Тренировочная сессия не найдена.", 404);
  }

  // Enforce server-side exam deadline
  if (
    session.isExam &&
    session.status === "active" &&
    session.examExpiresAt &&
    Date.now() >= session.examExpiresAt.getTime()
  ) {
    const finished = await finishTrainingSession(user, session.id, true);
    session = finished.session;
  }

  const messages = await db
    .select()
    .from(schema.sessionMessages)
    .where(eq(schema.sessionMessages.sessionId, session.id))
    .orderBy(asc(schema.sessionMessages.createdAt));

  const rawEvaluations = await db
    .select()
    .from(schema.evaluations)
    .where(eq(schema.evaluations.sessionId, session.id))
    .orderBy(asc(schema.evaluations.turnNumber));

  const maskExam = session.isExam && session.status === "active";

  const sanitizedPlan = maskExam
    ? {
        ...session.sessionPlanJson,
        quizQuestions: session.sessionPlanJson.quizQuestions?.map((q) => ({
          id: q.id,
          topic: q.topic,
          question: q.question,
          options: q.options.map((o) => ({ id: o.id, label: o.label, explanation: "" })),
          correctOptionId: "",
        })),
      }
    : session.sessionPlanJson;

  const remainingSeconds =
    session.isExam && session.status === "active" && session.examExpiresAt
      ? Math.max(0, Math.floor((session.examExpiresAt.getTime() - Date.now()) / 1000))
      : null;

  return {
    session: {
      ...session,
      sessionPlanJson: sanitizedPlan,
      remainingSeconds,
    },
    messages,
    evaluations: maskExam ? [] : rawEvaluations,
  };
}

export async function respondToSession(
  user: typeof schema.users.$inferSelect,
  sessionId: string,
  input: {
    answer: string;
    inputMode?: "text" | "voice" | "quiz_choice";
    selectedOptionId?: string;
  }
) {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.trainingSessions)
    .where(and(eq(schema.trainingSessions.id, sessionId), eq(schema.trainingSessions.userId, user.id)))
    .limit(1);

  const session = rows[0];
  if (!session) {
    throw new TrainingServiceError("Сессия не найдена.", 404);
  }
  if (session.status !== "active") {
    throw new TrainingServiceError("Эта тренировка уже завершена.", 409);
  }

  // Server-side exam timeout guard
  if (session.isExam && session.examExpiresAt && Date.now() >= session.examExpiresAt.getTime()) {
    const finished = await finishTrainingSession(user, session.id, true);
    return {
      expired: true,
      completed: true,
      session: finished.session,
      evaluation: null,
      nextMessage: null,
      summary: finished.summary,
    };
  }

  const history = await db
    .select()
    .from(schema.sessionMessages)
    .where(eq(schema.sessionMessages.sessionId, session.id))
    .orderBy(asc(schema.sessionMessages.createdAt));

  const lastAssistantMsg = [...history].reverse().find((m) => m.role === "assistant");
  const currentTurn = session.currentTurn;

  const [userMessage] = await db
    .insert(schema.sessionMessages)
    .values({
      sessionId: session.id,
      turnNumber: currentTurn,
      role: "user",
      inputMode: input.inputMode ?? "text",
      content: input.answer.trim(),
      payloadJson: input.selectedOptionId ? { selectedOptionId: input.selectedOptionId } : null,
    })
    .returning();

  let savedEvaluation: typeof schema.evaluations.$inferSelect;
  let nextAssistantText = "";

  // Quiz format grading
  if (session.format === "quiz" && session.sessionPlanJson.quizQuestions?.length) {
    const q = session.sessionPlanJson.quizQuestions[currentTurn - 1];
    if (!q) {
      throw new TrainingServiceError("Вопрос теста не найден.", 400);
    }
    const chosenId = input.selectedOptionId || input.answer.trim();
    const isCorrect = chosenId === q.correctOptionId;
    const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
    const chosenOpt = q.options.find((o) => o.id === chosenId);
    const score = isCorrect ? 100 : 25;

    const [insertedEval] = await db
      .insert(schema.evaluations)
      .values({
        sessionId: session.id,
        messageId: userMessage.id,
        turnNumber: currentTurn,
        score,
        criteriaJson: [
          {
            name: "Точность выбора",
            score,
            maxScore: 100,
            comment: isCorrect
              ? correctOpt?.explanation || "Выбран верный вариант."
              : `Выбран неверный вариант (${chosenOpt?.label || chosenId}). ${chosenOpt?.explanation || ""}`,
          },
        ],
        methodologyCheckJson: null,
        strengthsJson: isCorrect ? [`Уверенное знание темы «${q.topic}»`] : ["Выявлена конкретная зона пробела"],
        weaknessesJson: isCorrect
          ? ["Закрепите применение темы на практике"]
          : [`Ошибка в теме «${q.topic}»`],
        recommendationsJson: [correctOpt?.explanation || "Повторите теоретическую базу по этому вопросу."],
        improvedAnswer: `Верный вариант: ${correctOpt?.label || q.correctOptionId}\n\nПояснение: ${correctOpt?.explanation || ""}`,
        aiProvider: "quiz-engine",
      })
      .returning();

    savedEvaluation = insertedEval;

    if (!isCorrect) {
      await recordMistakeItem({
        userId: user.id,
        session,
        topicKey: q.topic.toLowerCase().slice(0, 64),
        topicLabel: q.topic,
        promptSnapshot: q.question,
        userAnswerSnapshot: chosenOpt?.label || input.answer,
        improvedAnswer: `${correctOpt?.label || ""}: ${correctOpt?.explanation || ""}`,
        score,
      });
    }

    const nextQ = session.sessionPlanJson.quizQuestions[currentTurn];
    if (nextQ) {
      nextAssistantText = nextQ.question;
    }
  } else {
    // AI evaluation with full dialogue history
    const evalPrompt = buildTurnEvaluationPrompt({
      track: session.track as "sales" | "interview",
      format: session.format,
      difficulty: session.difficulty,
      currentTurn,
      totalTurns: session.totalTurns,
      methodology: session.methodology ?? undefined,
      clientPersona: session.clientPersona ?? undefined,
      specialization: session.specialization ?? undefined,
      contextSummary: session.sessionPlanJson.contextSummary,
      history: history.map((m) => ({ role: m.role, content: m.content })),
      userAnswer: input.answer.trim(),
    });

    const aiEval = await generateStructuredWithFallback({
      schema: turnEvaluationSchema,
      systemInstruction: evalPrompt.systemInstruction,
      userPrompt: evalPrompt.userPrompt,
      maxOutputTokens: 2600,
    });

    const criteriaSum = aiEval.data.criteria.reduce((sum, c) => sum + c.score, 0);
    const maxSum = aiEval.data.criteria.reduce((sum, c) => sum + c.maxScore, 0);
    const normalizedScore =
      maxSum === 100
        ? Math.max(0, Math.min(100, criteriaSum))
        : Math.max(0, Math.min(100, aiEval.data.score));

    const [insertedEval] = await db
      .insert(schema.evaluations)
      .values({
        sessionId: session.id,
        messageId: userMessage.id,
        turnNumber: currentTurn,
        score: normalizedScore,
        criteriaJson: aiEval.data.criteria,
        methodologyCheckJson: aiEval.data.methodologyCheck ?? null,
        strengthsJson: aiEval.data.strengths,
        weaknessesJson: aiEval.data.weaknesses,
        recommendationsJson: aiEval.data.recommendations,
        improvedAnswer: aiEval.data.improvedAnswer,
        aiProvider: `${aiEval.provider} (${aiEval.model})`,
      })
      .returning();

    savedEvaluation = insertedEval;

    // Auto-record weak topic (< 70) into mistake_items
    if (normalizedScore < 70) {
      const topicLabel =
        aiEval.data.weakTopicLabel ||
        (session.track === "sales"
          ? `${session.methodology || "Продажи"}: ${session.format}`
          : `${session.specialization || "Интервью"}: ${session.format}`);
      const topicKey = `${session.track}:${session.methodology || session.format}:${topicLabel}`
        .toLowerCase()
        .slice(0, 80);

      await recordMistakeItem({
        userId: user.id,
        session,
        topicKey,
        topicLabel,
        promptSnapshot: lastAssistantMsg?.content || session.sessionPlanJson.title,
        userAnswerSnapshot: input.answer.trim(),
        improvedAnswer: aiEval.data.improvedAnswer,
        score: normalizedScore,
      });
    }

    if (currentTurn < session.totalTurns) {
      if (session.format === "bug_fix" && session.sessionPlanJson.bugFixTasks?.[currentTurn]) {
        const nextTask = session.sessionPlanJson.bugFixTasks[currentTurn];
        nextAssistantText = `${nextTask.title}\n\n${nextTask.context}`;
      } else {
        nextAssistantText =
          aiEval.data.followUpMessage?.trim() ||
          "Принято. Давайте перейдём к следующему аспекту задачи: как вы подтвердите свой подход измеримыми метриками?";
      }
    }
  }

  // Advance or finish session
  if (currentTurn >= session.totalTurns) {
    const finished = await finishTrainingSession(user, session.id, false);
    return {
      expired: false,
      completed: true,
      session: finished.session,
      userMessage,
      nextMessage: null,
      evaluation: savedEvaluation,
      summary: finished.summary,
    };
  }

  const nextTurn = currentTurn + 1;
  let nextMessage: typeof schema.sessionMessages.$inferSelect | null = null;
  if (nextAssistantText) {
    const [insertedNext] = await db
      .insert(schema.sessionMessages)
      .values({
        sessionId: session.id,
        turnNumber: nextTurn,
        role: "assistant",
        inputMode: "text",
        content: nextAssistantText,
      })
      .returning();
    nextMessage = insertedNext;
  }

  const [updatedSession] = await db
    .update(schema.trainingSessions)
    .set({ currentTurn: nextTurn })
    .where(eq(schema.trainingSessions.id, session.id))
    .returning();

  return {
    expired: false,
    completed: false,
    session: updatedSession,
    userMessage,
    nextMessage,
    evaluation: session.isExam ? null : savedEvaluation,
    summary: null,
  };
}

export async function getSessionHint(user: typeof schema.users.$inferSelect, sessionId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.trainingSessions)
    .where(and(eq(schema.trainingSessions.id, sessionId), eq(schema.trainingSessions.userId, user.id)))
    .limit(1);

  const session = rows[0];
  if (!session) {
    throw new TrainingServiceError("Сессия не найдена.", 404);
  }
  if (session.isExam) {
    throw new TrainingServiceError("Подсказки отключены в режиме экзамена.", 403);
  }

  const msgs = await db
    .select()
    .from(schema.sessionMessages)
    .where(eq(schema.sessionMessages.sessionId, session.id))
    .orderBy(desc(schema.sessionMessages.createdAt))
    .limit(4);

  const lastAssistant = msgs.find((m) => m.role === "assistant")?.content || session.sessionPlanJson.title;

  const prompt = buildHintPrompt({
    track: session.track as "sales" | "interview",
    methodology: session.methodology ?? undefined,
    lastPrompt: lastAssistant,
    contextSummary: session.sessionPlanJson.contextSummary,
  });

  const res = await generateStructuredWithFallback({
    schema: hintResponseSchema,
    systemInstruction: prompt.systemInstruction,
    userPrompt: prompt.userPrompt,
    fast: true,
    maxOutputTokens: 600,
  });

  return res.data;
}

export async function finishTrainingSession(
  user: typeof schema.users.$inferSelect,
  sessionId: string,
  expired = false
) {
  const db = getDb();
  const rows = await db
    .select()
    .from(schema.trainingSessions)
    .where(and(eq(schema.trainingSessions.id, sessionId), eq(schema.trainingSessions.userId, user.id)))
    .limit(1);

  const session = rows[0];
  if (!session) {
    throw new TrainingServiceError("Сессия не найдена.", 404);
  }

  if (session.status !== "active" && session.summaryJson) {
    const evals = await db
      .select()
      .from(schema.evaluations)
      .where(eq(schema.evaluations.sessionId, session.id))
      .orderBy(asc(schema.evaluations.turnNumber));
    return { session, summary: session.summaryJson, evaluations: evals };
  }

  const evals = await db
    .select()
    .from(schema.evaluations)
    .where(eq(schema.evaluations.sessionId, session.id))
    .orderBy(asc(schema.evaluations.turnNumber));

  const avgScore =
    evals.length > 0 ? Math.round(evals.reduce((sum, e) => sum + e.score, 0) / evals.length) : 0;

  let summary: SessionSummaryJson;
  if (evals.length === 0) {
    summary = {
      overallScore: 0,
      verdict: expired
        ? "Время экзамена истекло до отправки ответов."
        : "Сессия завершена досрочно без оценённых ответов.",
      strengths: ["Запуск тренировки выполнен"],
      weaknesses: ["Нет завершённых шагов для анализа"],
      recommendations: ["Пройдите хотя бы 2–3 шага, чтобы получить объективную оценку и персональный план."],
      nextFocus: session.methodology || session.specialization || "Повторный запуск",
    };
  } else {
    try {
      const turnSummaries = evals
        .map(
          (e) =>
            `Шаг ${e.turnNumber}: ${e.score}/100. Сильные: ${e.strengthsJson.join("; ")}. Слабые: ${e.weaknessesJson.join("; ")}`
        )
        .join("\n");

      const prompt = buildSessionSummaryPrompt({
        track: session.track as "sales" | "interview",
        title: session.sessionPlanJson.title,
        difficulty: session.difficulty,
        avgScore,
        turnSummaries,
      });

      const res = await generateStructuredWithFallback({
        schema: sessionSummarySchema,
        systemInstruction: prompt.systemInstruction,
        userPrompt: prompt.userPrompt,
        fast: true,
        maxOutputTokens: 1200,
      });
      summary = { ...res.data, overallScore: avgScore };
    } catch {
      summary = {
        overallScore: avgScore,
        verdict:
          avgScore >= 80
            ? "Сильный результат, подтверждающий высокий уровень подготовки."
            : avgScore >= 60
              ? "Хорошая база — закрепите слабые места через повторение."
              : "Требуется дополнительная проработка структуры и аргументации.",
        strengths: evals.flatMap((e) => e.strengthsJson).slice(0, 3),
        weaknesses: evals.flatMap((e) => e.weaknessesJson).slice(0, 3),
        recommendations: evals.flatMap((e) => e.recommendationsJson).slice(0, 3),
        nextFocus: session.methodology || session.specialization || "Работа над ошибками",
      };
    }
  }

  const [updated] = await db
    .update(schema.trainingSessions)
    .set({
      status: expired ? "expired" : "completed",
      overallScore: avgScore,
      summaryJson: summary,
      completedAt: new Date(),
    })
    .where(eq(schema.trainingSessions.id, session.id))
    .returning();

  // Recalculate adaptive level if enabled & session had real answers
  if (user.adaptiveEnabled && evals.length > 0) {
    await recalculateAdaptiveDifficulty(user, session.track as "sales" | "interview");
  }

  // Update matching open mistakes if user mastered the topic (>= 80)
  if (avgScore >= 80) {
    await resolveMasteredMistakes(user.id, session, avgScore);
  }

  return { session: updated, summary, evaluations: evals };
}

async function recordMistakeItem(params: {
  userId: string;
  session: typeof schema.trainingSessions.$inferSelect;
  topicKey: string;
  topicLabel: string;
  promptSnapshot: string;
  userAnswerSnapshot: string;
  improvedAnswer: string;
  score: number;
}) {
  const db = getDb();
  const existing = await db
    .select()
    .from(schema.mistakeItems)
    .where(and(eq(schema.mistakeItems.userId, params.userId), eq(schema.mistakeItems.topicKey, params.topicKey)))
    .limit(1);

  const nextReview = new Date(Date.now() + 24 * 60 * 60 * 1000);

  if (existing[0]) {
    const item = existing[0];
    await db
      .update(schema.mistakeItems)
      .set({
        lastScore: params.score,
        bestScore: Math.max(item.bestScore, params.score),
        attempts: item.attempts + 1,
        promptSnapshot: params.promptSnapshot,
        userAnswerSnapshot: params.userAnswerSnapshot,
        improvedAnswer: params.improvedAnswer,
        status: params.score >= 80 ? "mastered" : "in_progress",
        nextReviewAt: nextReview,
        updatedAt: new Date(),
      })
      .where(eq(schema.mistakeItems.id, item.id));
    return;
  }

  await db.insert(schema.mistakeItems).values({
    userId: params.userId,
    sourceSessionId: params.session.id,
    track: params.session.track,
    topicKey: params.topicKey,
    topicLabel: params.topicLabel,
    format: params.session.format,
    methodology: params.session.methodology,
    persona: params.session.clientPersona,
    specialization: params.session.specialization,
    promptSnapshot: params.promptSnapshot,
    userAnswerSnapshot: params.userAnswerSnapshot,
    improvedAnswer: params.improvedAnswer,
    firstScore: params.score,
    lastScore: params.score,
    bestScore: params.score,
    attempts: 1,
    status: "open",
    nextReviewAt: nextReview,
  });
}

async function resolveMasteredMistakes(
  userId: string,
  session: typeof schema.trainingSessions.$inferSelect,
  score: number
) {
  const db = getDb();
  const openItems = await db
    .select()
    .from(schema.mistakeItems)
    .where(and(eq(schema.mistakeItems.userId, userId), eq(schema.mistakeItems.track, session.track)));

  for (const item of openItems) {
    if (item.status === "mastered") continue;
    const matchesMethodology = session.methodology && item.methodology === session.methodology;
    const matchesFormat = !session.methodology && item.format === session.format;
    if (matchesMethodology || matchesFormat) {
      await db
        .update(schema.mistakeItems)
        .set({
          lastScore: score,
          bestScore: Math.max(item.bestScore, score),
          attempts: item.attempts + 1,
          status: "mastered",
          updatedAt: new Date(),
        })
        .where(eq(schema.mistakeItems.id, item.id));
    }
  }
}

export async function recalculateAdaptiveDifficulty(
  user: typeof schema.users.$inferSelect,
  track: "sales" | "interview"
) {
  const db = getDb();
  const recent = await db
    .select({ overallScore: schema.trainingSessions.overallScore })
    .from(schema.trainingSessions)
    .where(
      and(
        eq(schema.trainingSessions.userId, user.id),
        eq(schema.trainingSessions.track, track),
        eq(schema.trainingSessions.status, "completed")
      )
    )
    .orderBy(desc(schema.trainingSessions.completedAt))
    .limit(5);

  const validScores = recent.map((r) => r.overallScore).filter((s): s is number => typeof s === "number");
  if (validScores.length < 2) return;

  const avg = validScores.reduce((a, b) => a + b, 0) / validScores.length;
  const currentLevel = normalizeDifficulty(
    track === "sales" ? user.adaptiveSalesLevel : user.adaptiveInterviewLevel
  );
  const currentIndex = DIFFICULTY_LADDER.indexOf(currentLevel);

  let nextIndex = currentIndex;
  if (avg >= 82 && currentIndex < DIFFICULTY_LADDER.length - 1) {
    nextIndex = currentIndex + 1;
  } else if (avg < 55 && currentIndex > 0) {
    nextIndex = currentIndex - 1;
  }

  if (nextIndex !== currentIndex) {
    const nextLevel = DIFFICULTY_LADDER[nextIndex];
    await db
      .update(schema.users)
      .set(
        track === "sales"
          ? { adaptiveSalesLevel: nextLevel, updatedAt: new Date() }
          : { adaptiveInterviewLevel: nextLevel, updatedAt: new Date() }
      )
      .where(eq(schema.users.id, user.id));
  }
}
