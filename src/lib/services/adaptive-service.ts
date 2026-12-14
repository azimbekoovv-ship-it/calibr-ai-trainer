import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const DIFFICULTY_LADDER = ["junior", "middle", "senior", "expert"] as const;
export type ConcreteDifficulty = (typeof DIFFICULTY_LADDER)[number];

export function normalizeDifficulty(
  value: string | undefined | null,
  fallback: ConcreteDifficulty = "middle"
): ConcreteDifficulty {
  if (value === "junior" || value === "middle" || value === "senior" || value === "expert") {
    return value;
  }
  return fallback;
}

export interface AdaptiveTrackStatus {
  level: ConcreteDifficulty;
  nextLevel: ConcreteDifficulty | null;
  recentAvg: number | null;
  sampleSize: number;
  progressPercent: number;
  hint: string;
}

export async function getAdaptiveSnapshot(user: typeof schema.users.$inferSelect): Promise<{
  enabled: boolean;
  sales: AdaptiveTrackStatus;
  interview: AdaptiveTrackStatus;
}> {
  const [sales, interview] = await Promise.all([
    computeTrackStatus(user.id, "sales", normalizeDifficulty(user.adaptiveSalesLevel)),
    computeTrackStatus(user.id, "interview", normalizeDifficulty(user.adaptiveInterviewLevel)),
  ]);

  return {
    enabled: user.adaptiveEnabled,
    sales,
    interview,
  };
}

async function computeTrackStatus(
  userId: string,
  track: "sales" | "interview",
  currentLevel: ConcreteDifficulty
): Promise<AdaptiveTrackStatus> {
  const db = getDb();
  const rows = await db
    .select({ overallScore: schema.trainingSessions.overallScore })
    .from(schema.trainingSessions)
    .where(
      and(
        eq(schema.trainingSessions.userId, userId),
        eq(schema.trainingSessions.track, track),
        eq(schema.trainingSessions.status, "completed")
      )
    )
    .orderBy(desc(schema.trainingSessions.completedAt))
    .limit(5);

  const scores = rows.map((r) => r.overallScore).filter((s): s is number => typeof s === "number");
  const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  const idx = DIFFICULTY_LADDER.indexOf(currentLevel);
  const nextLevel = idx < DIFFICULTY_LADDER.length - 1 ? DIFFICULTY_LADDER[idx + 1] : null;

  let progressPercent = 25;
  let hint = "Пройдите минимум 2 тренировки для автоматической калибровки уровня.";

  if (avg !== null) {
    progressPercent = Math.max(10, Math.min(100, Math.round((avg / 82) * 100)));
    if (scores.length < 2) {
      hint = `Последний балл: ${avg}/100. Пройдите ещё 1 тренировку для расчёта адаптации.`;
    } else if (nextLevel && avg >= 80) {
      hint = `Средний балл ${avg}/100 — вы в шаге от перехода на уровень ${nextLevel.toUpperCase()}.`;
    } else if (avg < 55 && idx > 0) {
      hint = `Средний балл ${avg}/100 — система упростит следующие задания для закрепления базы.`;
    } else {
      hint = `Скользящее среднее: ${avg}/100 по ${scores.length} сессиям. Цель повышения: ≥ 82.`;
    }
  }

  return {
    level: currentLevel,
    nextLevel,
    recentAvg: avg,
    sampleSize: scores.length,
    progressPercent,
    hint,
  };
}
