import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { finishTrainingSession, TrainingServiceError } from "@/lib/services/training-service";

const uuidSchema = z.string().uuid();

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сессии." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const expired = Boolean(body?.expired);
    const user = await getOrCreateCurrentUser();
    const result = await finishTrainingSession(user, id, expired);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof TrainingServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/training/sessions/[id]/finish]", error);
    return NextResponse.json({ error: "Не удалось завершить тренировку." }, { status: 500 });
  }
}
