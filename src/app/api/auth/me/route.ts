import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { getOrCreateCurrentUser, toPublicUser } from "@/lib/auth/session";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        dbConfigured: false,
        user: null,
        message: "База данных не настроена (DATABASE_URL отсутствует).",
      },
      { status: 200 }
    );
  }

  try {
    const user = await getOrCreateCurrentUser();
    return NextResponse.json({
      dbConfigured: true,
      user: toPublicUser(user),
    });
  } catch (error) {
    console.error("[GET /api/auth/me]", error);
    return NextResponse.json({ error: "Не удалось загрузить профиль пользователя." }, { status: 500 });
  }
}
