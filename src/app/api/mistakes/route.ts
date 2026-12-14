import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false, mistakes: [] }, { status: 200 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.mistakeItems)
      .where(eq(schema.mistakeItems.userId, user.id))
      .orderBy(asc(schema.mistakeItems.nextReviewAt), desc(schema.mistakeItems.updatedAt));

    return NextResponse.json({ dbConfigured: true, mistakes: rows });
  } catch (error) {
    console.error("[GET /api/mistakes]", error);
    return NextResponse.json({ error: "Не удалось загрузить очередь ошибок." }, { status: 500 });
  }
}
