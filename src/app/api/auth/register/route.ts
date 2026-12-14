import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { hashPassword } from "@/lib/auth/password";
import {
  generateTelegramLinkCode,
  getCurrentUser,
  setSessionCookie,
  toPublicUser,
} from "@/lib/auth/session";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Имя должно содержать минимум 2 символа").max(80),
  email: z.string().trim().toLowerCase().email("Введите корректный email"),
  password: z.string().min(8, "Пароль должен содержать минимум 8 символов").max(128),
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
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Проверьте корректность полей." },
        { status: 400 }
      );
    }

    const { name, email, password } = parsed.data;
    const db = getDb();

    const existingEmail = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);

    if (existingEmail.length > 0) {
      return NextResponse.json({ error: "Пользователь с таким email уже зарегистрирован." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const current = await getCurrentUser();

    // Seamlessly upgrade active guest account so no training progress is lost
    if (current && current.isGuest) {
      const [upgraded] = await db
        .update(schema.users)
        .set({
          name,
          email,
          passwordHash,
          isGuest: false,
          telegramLinkCode: current.telegramLinkCode || generateTelegramLinkCode(),
          updatedAt: new Date(),
        })
        .where(eq(schema.users.id, current.id))
        .returning();

      await setSessionCookie(upgraded.id);
      return NextResponse.json({ user: toPublicUser(upgraded), upgradedGuest: true }, { status: 201 });
    }

    const [created] = await db
      .insert(schema.users)
      .values({
        name,
        email,
        passwordHash,
        isGuest: false,
        telegramLinkCode: generateTelegramLinkCode(),
      })
      .returning();

    await setSessionCookie(created.id);
    return NextResponse.json({ user: toPublicUser(created), upgradedGuest: false }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/auth/register]", error);
    return NextResponse.json({ error: "Ошибка при регистрации аккаунта." }, { status: 500 });
  }
}
