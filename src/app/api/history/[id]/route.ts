import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

const uuidSchema = z.string().uuid();

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID тренировки." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();

    const rows = await db
      .select()
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.id, id), eq(schema.trainingSessions.userId, user.id)))
      .limit(1);

    const session = rows[0];
    if (!session) {
      return NextResponse.json({ error: "Тренировка не найдена." }, { status: 404 });
    }

    const [messages, evaluations] = await Promise.all([
      db
        .select()
        .from(schema.sessionMessages)
        .where(eq(schema.sessionMessages.sessionId, session.id))
        .orderBy(asc(schema.sessionMessages.createdAt)),
      db
        .select()
        .from(schema.evaluations)
        .where(eq(schema.evaluations.sessionId, session.id))
        .orderBy(asc(schema.evaluations.turnNumber)),
    ]);

    return NextResponse.json({ session, messages, evaluations });
  } catch (error) {
    console.error("[GET /api/history/[id]]", error);
    return NextResponse.json({ error: "Не удалось загрузить разбор тренировки." }, { status: 500 });
  }
}
