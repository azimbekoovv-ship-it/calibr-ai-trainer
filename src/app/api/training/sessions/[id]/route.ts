import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { getSessionForUser, TrainingServiceError } from "@/lib/services/training-service";

const uuidSchema = z.string().uuid();

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сессии." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const data = await getSessionForUser(user, id);
    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof TrainingServiceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[GET /api/training/sessions/[id]]", error);
    return NextResponse.json({ error: "Не удалось загрузить сессию." }, { status: 500 });
  }
}
