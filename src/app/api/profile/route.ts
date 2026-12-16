import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { generateTelegramLinkCode, getOrCreateCurrentUser, toPublicUser } from "@/lib/auth/session";
import { getAdaptiveSnapshot } from "@/lib/services/adaptive-service";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  roleGoal: z.string().trim().max(160).nullable().optional(),
  adaptiveEnabled: z.boolean().optional(),
  speechLang: z.enum(["ru-RU", "en-US"]).optional(),
  preferredTheme: z.enum(["light", "dark", "system"]).optional(),
  regenerateTelegramCode: z.boolean().optional(),
});

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false, user: null, adaptive: null }, { status: 200 });
  }
  try {
    const user = await getOrCreateCurrentUser();
    const adaptive = await getAdaptiveSnapshot(user);
    return NextResponse.json({ dbConfigured: true, user: toPublicUser(user), adaptive });
  } catch (error) {
    console.error("[GET /api/profile]", error);
    return NextResponse.json({ error: "Не удалось загрузить профиль." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не подключена. Добавьте DATABASE_URL в .env.local." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Неверные данные." }, { status: 400 });
    }

    const current = await getOrCreateCurrentUser();
    const db = getDb();

    const [updated] = await db
      .update(schema.users)
      .set({
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.roleGoal !== undefined ? { roleGoal: parsed.data.roleGoal } : {}),
        ...(parsed.data.adaptiveEnabled !== undefined ? { adaptiveEnabled: parsed.data.adaptiveEnabled } : {}),
        ...(parsed.data.speechLang !== undefined ? { speechLang: parsed.data.speechLang } : {}),
        ...(parsed.data.preferredTheme !== undefined ? { preferredTheme: parsed.data.preferredTheme } : {}),
        ...(parsed.data.regenerateTelegramCode ? { telegramLinkCode: generateTelegramLinkCode() } : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, current.id))
      .returning();

    return NextResponse.json({ user: toPublicUser(updated) });
  } catch (error) {
    console.error("[PATCH /api/profile]", error);
    return NextResponse.json({ error: "Не удалось сохранить настройки профиля." }, { status: 500 });
  }
}
