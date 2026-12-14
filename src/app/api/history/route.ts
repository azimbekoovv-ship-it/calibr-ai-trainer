import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false, sessions: [] }, { status: 200 });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();
    const url = new URL(request.url);
    const track = url.searchParams.get("track") || "all";
    const methodology = url.searchParams.get("methodology") || "all";
    const examOnly = url.searchParams.get("examOnly") === "1";
    const scoreRange = url.searchParams.get("scoreRange") || "all";
    const q = (url.searchParams.get("q") || "").trim().toLowerCase();

    const rows = await db
      .select()
      .from(schema.trainingSessions)
      .where(eq(schema.trainingSessions.userId, user.id))
      .orderBy(desc(schema.trainingSessions.startedAt))
      .limit(100);

    const filtered = rows.filter((s) => {
      if (track !== "all" && s.track !== track) return false;
      if (methodology !== "all" && s.methodology !== methodology) return false;
      if (examOnly && !s.isExam) return false;
      const sc = s.overallScore ?? -1;
      if (scoreRange === "high" && sc < 80) return false;
      if (scoreRange === "mid" && (sc < 60 || sc >= 80)) return false;
      if (scoreRange === "low" && (sc < 0 || sc >= 60)) return false;
      if (q) {
        const hay = [
          s.sessionPlanJson.title,
          s.domain,
          s.specialization,
          s.methodology,
          s.format,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return NextResponse.json({
      dbConfigured: true,
      sessions: filtered.map((s) => ({
        id: s.id,
        title: s.sessionPlanJson.title,
        track: s.track,
        channel: s.channel,
        format: s.format,
        methodology: s.methodology,
        domain: s.domain,
        specialization: s.specialization,
        clientPersona: s.clientPersona,
        difficulty: s.difficulty,
        isExam: s.isExam,
        status: s.status,
        score: s.overallScore,
        turns: s.totalTurns,
        startedAt: s.startedAt,
        completedAt: s.completedAt,
      })),
    });
  } catch (error) {
    console.error("[GET /api/history]", error);
    return NextResponse.json({ error: "Не удалось загрузить историю тренировок." }, { status: 500 });
  }
}
