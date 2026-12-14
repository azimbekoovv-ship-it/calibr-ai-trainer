import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import type { LearningPlanItemJson } from "@/db/schema";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { AINotConfiguredError, generateStructuredWithFallback } from "@/lib/ai/router";
import { generatedLearningPlanSchema } from "@/lib/ai/schemas";
import { buildLearningPlanPrompt } from "@/lib/ai/prompts";

const generateSchema = z.object({
  goal: z.string().trim().min(5, "Опишите цель обучения (минимум 5 символов)").max(400),
  horizonDays: z.union([z.literal(7), z.literal(14), z.literal(30)]).default(7),
  focusTrack: z.enum(["sales", "interview", "mixed"]).default("mixed"),
});

const patchSchema = z.object({
  planId: z.string().uuid(),
  stepId: z.string().min(1),
  completed: z.boolean(),
});

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false, plan: null }, { status: 200 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.learningPlans)
      .where(and(eq(schema.learningPlans.userId, user.id), eq(schema.learningPlans.isActive, true)))
      .orderBy(desc(schema.learningPlans.createdAt))
      .limit(1);

    return NextResponse.json({ dbConfigured: true, plan: rows[0] ?? null });
  } catch (error) {
    console.error("[GET /api/learning-plan]", error);
    return NextResponse.json({ error: "Не удалось загрузить план обучения." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не подключена. Добавьте DATABASE_URL в .env.local и выполните npm run db:push." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = generateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Проверьте параметры плана." }, { status: 400 });
    }

    const user = await getOrCreateCurrentUser();
    const db = getDb();

    const [mistakes, recentSessions] = await Promise.all([
      db
        .select()
        .from(schema.mistakeItems)
        .where(eq(schema.mistakeItems.userId, user.id))
        .orderBy(desc(schema.mistakeItems.updatedAt))
        .limit(8),
      db
        .select()
        .from(schema.trainingSessions)
        .where(eq(schema.trainingSessions.userId, user.id))
        .orderBy(desc(schema.trainingSessions.startedAt))
        .limit(8),
    ]);

    const weakTopics = mistakes
      .filter((m) => m.status !== "mastered")
      .map((m) => `${m.topicLabel} (${m.lastScore}/100)`);

    const recentPerf =
      recentSessions.length > 0
        ? recentSessions
            .map(
              (s) =>
                `${s.track}/${s.methodology || s.format} (${s.difficulty}): ${
                  s.overallScore !== null ? `${s.overallScore}/100` : s.status
                }`
            )
            .join(", ")
        : "Новичок на платформе — стартовая диагностика";

    const prompt = buildLearningPlanPrompt({
      goal: parsed.data.goal,
      horizonDays: parsed.data.horizonDays,
      focusTrack: parsed.data.focusTrack,
      weakTopics,
      recentPerformance: recentPerf,
    });

    const ai = await generateStructuredWithFallback({
      schema: generatedLearningPlanSchema,
      systemInstruction: prompt.systemInstruction,
      userPrompt: prompt.userPrompt,
      maxOutputTokens: 2400,
    });

    // Deactivate previous plans
    await db
      .update(schema.learningPlans)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(schema.learningPlans.userId, user.id));

    const items: LearningPlanItemJson[] = ai.data.items.map((item, idx) => ({
      ...item,
      id: item.id || `step-${idx + 1}`,
      completed: false,
    }));

    const [created] = await db
      .insert(schema.learningPlans)
      .values({
        userId: user.id,
        title: ai.data.title,
        goal: parsed.data.goal,
        horizonDays: parsed.data.horizonDays,
        focusTrack: parsed.data.focusTrack,
        itemsJson: items,
        isActive: true,
      })
      .returning();

    return NextResponse.json({ plan: created, provider: ai.provider, model: ai.model }, { status: 201 });
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    console.error("[POST /api/learning-plan]", error);
    return NextResponse.json({ error: "Не удалось сформировать AI-план обучения." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверные параметры обновления шага." }, { status: 400 });
    }

    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.learningPlans)
      .where(and(eq(schema.learningPlans.id, parsed.data.planId), eq(schema.learningPlans.userId, user.id)))
      .limit(1);

    const plan = rows[0];
    if (!plan) {
      return NextResponse.json({ error: "План не найден." }, { status: 404 });
    }

    const nextItems = plan.itemsJson.map((item) =>
      item.id === parsed.data.stepId ? { ...item, completed: parsed.data.completed } : item
    );

    const [updated] = await db
      .update(schema.learningPlans)
      .set({ itemsJson: nextItems, updatedAt: new Date() })
      .where(eq(schema.learningPlans.id, plan.id))
      .returning();

    return NextResponse.json({ plan: updated });
  } catch (error) {
    console.error("[PATCH /api/learning-plan]", error);
    return NextResponse.json({ error: "Не удалось обновить статус шага." }, { status: 500 });
  }
}
