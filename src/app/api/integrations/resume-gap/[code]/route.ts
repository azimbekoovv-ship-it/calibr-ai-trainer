import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "База данных не подключена." }, { status: 503, headers: corsHeaders });
  }

  const { code } = await params;
  const cleanCode = code.trim().toLowerCase();
  if (!cleanCode || cleanCode.length > 32) {
    return NextResponse.json({ error: "Некорректный код ссылки." }, { status: 400, headers: corsHeaders });
  }

  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(schema.resumeGapLinks)
      .where(eq(schema.resumeGapLinks.code, cleanCode))
      .limit(1);

    const record = rows[0];
    if (!record) {
      return NextResponse.json({ error: "Персональная ссылка не найдена." }, { status: 404, headers: corsHeaders });
    }
    if (record.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "Срок действия ссылки истёк." }, { status: 410, headers: corsHeaders });
    }

    await db
      .update(schema.resumeGapLinks)
      .set({ clicksCount: sql`${schema.resumeGapLinks.clicksCount} + 1` })
      .where(eq(schema.resumeGapLinks.code, cleanCode));

    const botUsername = (process.env.TELEGRAM_BOT_USERNAME?.trim() || "calibr_trainer_bot").replace(/^@/, "");

    return NextResponse.json(
      {
        code: record.code,
        position: record.position,
        matchPercent: record.matchPercent,
        missingSkills: record.missingSkills,
        vacancyDescription: record.vacancyDescription,
        candidateName: record.candidateName,
        telegramUrl: `https://t.me/${botUsername}?start=gap_${record.code}`,
        expiresAt: record.expiresAt.toISOString(),
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error("[GET /api/integrations/resume-gap/[code]]", error);
    return NextResponse.json({ error: "Ошибка загрузки данных по ссылке." }, { status: 500, headers: corsHeaders });
  }
}
