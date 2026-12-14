import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { AINotConfiguredError } from "@/lib/ai/router";
import { getSessionHint, TrainingServiceError } from "@/lib/services/training-service";

const uuidSchema = z.string().uuid();

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сессии." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const hint = await getSessionHint(user, id);
    return NextResponse.json(hint);
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    if (error instanceof TrainingServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/training/sessions/[id]/hint]", error);
    return NextResponse.json({ error: "Не удалось получить подсказку." }, { status: 500 });
  }
}
