import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

const scenarioConfigSchema = z.object({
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
});

const createScenarioSchema = z.object({
  track: z.enum(["sales", "interview"]),
  title: z.string().trim().min(2, "Укажите название сценария").max(160),
  description: z.string().trim().max(1000).default(""),
  configJson: scenarioConfigSchema,
});

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false, scenarios: [] }, { status: 200 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.customScenarios)
      .where(eq(schema.customScenarios.userId, user.id))
      .orderBy(desc(schema.customScenarios.createdAt));

    return NextResponse.json({ dbConfigured: true, scenarios: rows });
  } catch (error) {
    console.error("[GET /api/scenarios]", error);
    return NextResponse.json({ error: "Не удалось загрузить сценарии." }, { status: 500 });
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
    const parsed = createScenarioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Проверьте поля сценария." },
        { status: 400 }
      );
    }

    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const [created] = await db
      .insert(schema.customScenarios)
      .values({
        userId: user.id,
        track: parsed.data.track,
        title: parsed.data.title,
        description: parsed.data.description,
        configJson: parsed.data.configJson,
      })
      .returning();

    return NextResponse.json({ scenario: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/scenarios]", error);
    return NextResponse.json({ error: "Не удалось создать сценарий." }, { status: 500 });
  }
}
