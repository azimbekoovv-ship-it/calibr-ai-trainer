import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

const uuidSchema = z.string().uuid();
const patchSchema = z.object({
  status: z.enum(["open", "in_progress", "mastered"]).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID записи." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Неверные данные обновления." }, { status: 400 });
    }

    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const [updated] = await db
      .update(schema.mistakeItems)
      .set({
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.mistakeItems.id, id), eq(schema.mistakeItems.userId, user.id)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Запись не найдена." }, { status: 404 });
    }
    return NextResponse.json({ mistake: updated });
  } catch (error) {
    console.error("[PATCH /api/mistakes/[id]]", error);
    return NextResponse.json({ error: "Не удалось обновить тему." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID записи." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const deleted = await db
      .delete(schema.mistakeItems)
      .where(and(eq(schema.mistakeItems.id, id), eq(schema.mistakeItems.userId, user.id)))
      .returning({ id: schema.mistakeItems.id });

    if (!deleted[0]) {
      return NextResponse.json({ error: "Запись не найдена." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("[DELETE /api/mistakes/[id]]", error);
    return NextResponse.json({ error: "Не удалось удалить запись." }, { status: 500 });
  }
}
