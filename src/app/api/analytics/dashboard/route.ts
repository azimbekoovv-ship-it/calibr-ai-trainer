import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured, schema } from "@/db";
import { getOrCreateCurrentUser } from "@/lib/auth/session";
import { getAdaptiveSnapshot } from "@/lib/services/adaptive-service";
import { METHODOLOGIES } from "@/data/methodologies";

function formatShortDate(date: Date): string {
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
}

function computeStreakDays(dates: Date[]): { current: number; best: number } {
  if (dates.length === 0) return { current: 0, best: 0 };
  const uniqueDays = Array.from(
    new Set(
      dates.map((d) => {
        const copy = new Date(d);
        copy.setHours(0, 0, 0, 0);
        return copy.getTime();
      })
    )
  ).sort((a, b) => b - a);

  const dayMs = 24 * 60 * 60 * 1000;
  let best = 1;
  let run = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    if (uniqueDays[i - 1] - uniqueDays[i] === dayMs) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffFromToday = Math.round((today.getTime() - uniqueDays[0]) / dayMs);
  let current = 0;
  if (diffFromToday <= 1) {
    current = 1;
    for (let i = 1; i < uniqueDays.length; i++) {
      if (uniqueDays[i - 1] - uniqueDays[i] === dayMs) current += 1;
      else break;
    }
  }
  return { current, best };
}

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      dbConfigured: false,
      kpis: {
        avgScore: 0,
        deltaScore: 0,
        totalCompleted: 0,
        salesCompleted: 0,
        interviewCompleted: 0,
        streakCurrent: 0,
        streakBest: 0,
        openMistakes: 0,
      },
      progressSeries: [],
      radarSeries: [],
      methodologyMastery: METHODOLOGIES.map((m) => ({
        code: m.code,
        label: m.formula,
        score: null,
        sessions: 0,
      })),
      weakTopics: [],
      activeSessions: [],
      recentSessions: [],
      activePlan: null,
      adaptive: null,
    });
  }

  try {
    const user = await getOrCreateCurrentUser();
    const db = getDb();

    const [sessions, mistakes, activePlans, adaptive] = await Promise.all([
      db
        .select()
        .from(schema.trainingSessions)
        .where(eq(schema.trainingSessions.userId, user.id))
        .orderBy(desc(schema.trainingSessions.startedAt))
        .limit(100),
      db
        .select()
        .from(schema.mistakeItems)
        .where(eq(schema.mistakeItems.userId, user.id))
        .orderBy(desc(schema.mistakeItems.updatedAt))
        .limit(20),
      db
        .select()
        .from(schema.learningPlans)
        .where(and(eq(schema.learningPlans.userId, user.id), eq(schema.learningPlans.isActive, true)))
        .orderBy(desc(schema.learningPlans.createdAt))
        .limit(1),
      getAdaptiveSnapshot(user),
    ]);

    const completed = sessions.filter(
      (s) => (s.status === "completed" || s.status === "expired") && typeof s.overallScore === "number"
    );
    const activeSessions = sessions.filter((s) => s.status === "active").slice(0, 3);

    const salesCompleted = completed.filter((s) => s.track === "sales");
    const interviewCompleted = completed.filter((s) => s.track === "interview");

    const avgScore =
      completed.length > 0
        ? Math.round(completed.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / completed.length)
        : 0;

    // Delta between recent 5 and previous 5
    const recent5 = completed.slice(0, 5);
    const prev5 = completed.slice(5, 10);
    const recent5Avg =
      recent5.length > 0 ? recent5.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / recent5.length : 0;
    const prev5Avg =
      prev5.length > 0 ? prev5.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / prev5.length : recent5Avg;
    const deltaScore = Math.round((recent5Avg - prev5Avg) * 10) / 10;

    const streak = computeStreakDays(completed.map((s) => s.completedAt ?? s.startedAt));

    // Time series grouped by date (chronological)
    const byDate = new Map<
      string,
      { label: string; ts: number; all: number[]; sales: number[]; interview: number[] }
    >();
    for (const s of [...completed].reverse()) {
      const d = s.completedAt ?? s.startedAt;
      const key = d.toISOString().slice(0, 10);
      if (!byDate.has(key)) {
        byDate.set(key, { label: formatShortDate(d), ts: d.getTime(), all: [], sales: [], interview: [] });
      }
      const bucket = byDate.get(key)!;
      const sc = s.overallScore ?? 0;
      bucket.all.push(sc);
      if (s.track === "sales") bucket.sales.push(sc);
      else bucket.interview.push(sc);
    }

    const avgArr = (arr: number[]) =>
      arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    const progressSeries = Array.from(byDate.values())
      .sort((a, b) => a.ts - b.ts)
      .slice(-14)
      .map((b) => ({
        date: b.label,
        all: avgArr(b.all),
        sales: avgArr(b.sales),
        interview: avgArr(b.interview),
      }));

    // 12 Methodologies mastery
    const methodologyMastery = METHODOLOGIES.map((m) => {
      const matching = salesCompleted.filter((s) => s.methodology === m.code);
      const score =
        matching.length > 0
          ? Math.round(matching.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / matching.length)
          : null;
      return {
        code: m.code,
        label: m.formula,
        score,
        sessions: matching.length,
      };
    });

    // 6-axis Competency Radar computed from real session tracks & formats
    const avgByFilter = (predicate: (s: (typeof completed)[number]) => boolean) => {
      const list = completed.filter(predicate);
      if (list.length === 0) return 0;
      return Math.round(list.reduce((sum, s) => sum + (s.overallScore ?? 0), 0) / list.length);
    };

    const radarSeries = [
      { skill: "Методики", score: avgByFilter((s) => s.track === "sales") },
      { skill: "Возражения", score: avgByFilter((s) => s.format === "objections" || s.format === "client_sim") },
      { skill: "Тексты и питч", score: avgByFilter((s) => s.format === "copywriting" || s.format === "presentation") },
      { skill: "Интервью", score: avgByFilter((s) => s.track === "interview") },
      { skill: "Кейсы", score: avgByFilter((s) => s.format === "case_study" || s.format === "free_answer") },
      { skill: "Поиск ошибок", score: avgByFilter((s) => s.format === "bug_fix" || s.format === "quiz") },
    ];

    const openMistakes = mistakes.filter((m) => m.status !== "mastered");

    return NextResponse.json({
      dbConfigured: true,
      kpis: {
        avgScore,
        deltaScore,
        totalCompleted: completed.length,
        salesCompleted: salesCompleted.length,
        interviewCompleted: interviewCompleted.length,
        streakCurrent: streak.current,
        streakBest: streak.best,
        openMistakes: openMistakes.length,
      },
      progressSeries,
      radarSeries,
      methodologyMastery,
      weakTopics: openMistakes.slice(0, 4).map((m) => ({
        id: m.id,
        topic: m.topicLabel,
        track: m.track,
        score: m.lastScore,
        attempts: m.attempts,
      })),
      activeSessions: activeSessions.map((s) => ({
        id: s.id,
        title: s.sessionPlanJson.title,
        track: s.track,
        tag: s.methodology || s.format,
        currentTurn: s.currentTurn,
        totalTurns: s.totalTurns,
        isExam: s.isExam,
      })),
      recentSessions: completed.slice(0, 8).map((s) => ({
        id: s.id,
        title: s.sessionPlanJson.title,
        track: s.track,
        format: s.format,
        methodology: s.methodology,
        subtitle: s.specialization || s.domain || s.clientPersona || "",
        difficulty: s.difficulty,
        isExam: s.isExam,
        score: s.overallScore ?? 0,
        channel: s.channel,
        date: (s.completedAt ?? s.startedAt).toISOString(),
      })),
      activePlan: activePlans[0] ?? null,
      adaptive,
    });
  } catch (error) {
    console.error("[GET /api/analytics/dashboard]", error);
    return NextResponse.json({ error: "Не удалось загрузить аналитику." }, { status: 500 });
  }
}
