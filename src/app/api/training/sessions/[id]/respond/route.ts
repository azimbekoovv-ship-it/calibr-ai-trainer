import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { AINotConfiguredError } from "@/lib/ai/router";
import { respondToSession, TrainingServiceError } from "@/lib/services/training-service";

const uuidSchema = z.string().uuid();
const respondSchema = z.object({
  answer: z.string().trim().min(1, "Ответ не может быть пустым").max(8000),
  inputMode: z.enum(["text", "voice", "quiz_choice"]).default("text"),
  selectedOptionId: z.string().max(16).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сессии." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Неверный формат ответа." }, { status: 400 });
    }

    const user = await getOrCreateCurrentUser();
    const result = await respondToSession(user, id, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    if (error instanceof TrainingServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/training/sessions/[id]/respond]", error);
    return NextResponse.json({ error: "Ошибка при обработке ответа." }, { status: 500 });
  }
}
