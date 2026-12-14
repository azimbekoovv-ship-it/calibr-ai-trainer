import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { AINotConfiguredError } from "@/lib/ai/router";
import { createTrainingSession, TrainingServiceError } from "@/lib/services/training-service";

const createSessionSchema = z.object({
  track: z.enum(["sales", "interview"]),
  format: z.string().min(2).max(40),
  difficulty: z.enum(["adaptive", "junior", "middle", "senior", "expert"]).default("adaptive"),
  methodology: z.string().max(24).optional(),
  domain: z.string().max(160).optional(),
  specialization: z.string().max(200).optional(),
  clientPersona: z.string().max(40).optional(),
  isExam: z.boolean().optional(),
  examMinutes: z.number().int().min(3).max(60).optional(),
  scenarioId: z.string().uuid().optional(),
  resumeGapCode: z.string().max(32).optional(),
  selectedGapSkill: z.string().max(200).optional(),
  customContext: z.string().max(4000).optional(),
  vacancyText: z.string().max(8000).optional(),
  vacancyContext: z
    .object({
      position: z.string(),
      grade: z.string(),
      mustHave: z.array(z.string()),
      niceToHave: z.array(z.string()).optional(),
      interviewFocus: z.array(z.string()),
      questionPlan: z.array(z.string()),
      rawText: z.string().optional(),
    })
    .nullable()
    .optional(),
  totalTurns: z.number().int().min(2).max(8).optional(),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не подключена. Добавьте DATABASE_URL в .env.local и выполните npm run db:push." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Неверные параметры тренировки." },
        { status: 400 }
      );
    }

    const user = await getOrCreateCurrentUser();
    const result = await createTrainingSession(user, { ...parsed.data, channel: "web" });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    if (error instanceof TrainingServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/training/sessions]", error);
    return NextResponse.json({ error: "Не удалось создать тренировочную сессию." }, { status: 500 });
  }
}
