import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

const uuidSchema = z.string().uuid();

const updateScenarioSchema = z.object({
  track: z.enum(["sales", "interview"]).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  configJson: z
    .object({
      methodology: z.string().max(24).optional(),
      industry: z.string().max(120).optional(),
      product: z.string().max(240).optional(),
      targetAudience: z.string().max(240).optional(),
      painPoints: z.string().max(1000).optional(),
      clientPersona: z.string().max(40).optional(),
      salesFormat: z.string().max(40).optional(),
      domain: z.string().max(120).optional(),
      role: z.string().max(160).optional(),
      stack: z.string().max(600).optional(),
      interviewFormat: z.string().max(40).optional(),
      vacancyText: z.string().max(8000).optional(),
    })
    .optional(),
});

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сценария." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.customScenarios)
      .where(and(eq(schema.customScenarios.id, id), eq(schema.customScenarios.userId, user.id)))
      .limit(1);

    if (!rows[0]) {
      return NextResponse.json({ error: "Сценарий не найден." }, { status: 404 });
    }
    return NextResponse.json({ scenario: rows[0] });
  } catch (error) {
    console.error("[GET /api/scenarios/[id]]", error);
    return NextResponse.json({ error: "Ошибка загрузки сценария." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сценария." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = updateScenarioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Неверные данные." }, { status: 400 });
    }

    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const [updated] = await db
      .update(schema.customScenarios)
      .set({
        ...(parsed.data.track !== undefined ? { track: parsed.data.track } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.configJson !== undefined ? { configJson: parsed.data.configJson } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(schema.customScenarios.id, id), eq(schema.customScenarios.userId, user.id)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Сценарий не найден." }, { status: 404 });
    }
    return NextResponse.json({ scenario: updated });
  } catch (error) {
    console.error("[PATCH /api/scenarios/[id]]", error);
    return NextResponse.json({ error: "Ошибка обновления сценария." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503 });
  }

  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Некорректный ID сценария." }, { status: 400 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const deleted = await db
      .delete(schema.customScenarios)
      .where(and(eq(schema.customScenarios.id, id), eq(schema.customScenarios.userId, user.id)))
      .returning({ id: schema.customScenarios.id });

    if (!deleted[0]) {
      return NextResponse.json({ error: "Сценарий не найден." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("[DELETE /api/scenarios/[id]]", error);
    return NextResponse.json({ error: "Ошибка удаления сценария." }, { status: 500 });
  }
}
