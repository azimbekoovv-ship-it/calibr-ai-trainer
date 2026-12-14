"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  TrendingUp,
  Briefcase,
  Flame,
  RotateCcw,
  ArrowRight,
  Clock,
  CheckCircle2,
  Send,
  SlidersHorizontal,
  BookOpen,
  Play,
  Database,
} from "lucide-react";
import { METHODOLOGIES } from "@/data/methodologies";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreBadge, ScoreRing } from "@/components/ui/ScoreRing";
import { DashboardCharts, type ProgressPoint, type RadarPoint } from "./DashboardCharts";

interface DashboardResponse {
  dbConfigured: boolean;
  kpis: {
    avgScore: number;
    deltaScore: number;
    totalCompleted: number;
    salesCompleted: number;
    interviewCompleted: number;
    streakCurrent: number;
    streakBest: number;
    openMistakes: number;
  };
  progressSeries: ProgressPoint[];
  radarSeries: RadarPoint[];
  methodologyMastery: Array<{ code: string; label: string; score: number | null; sessions: number }>;
  weakTopics: Array<{ id: string; topic: string; track: string; score: number; attempts: number }>;
  activeSessions: Array<{
    id: string;
    title: string;
    track: string;
    tag: string;
    currentTurn: number;
    totalTurns: number;
    isExam: boolean;
  }>;
  recentSessions: Array<{
    id: string;
    title: string;
    track: string;
    format: string;
    methodology: string | null;
    subtitle: string;
    difficulty: string;
    isExam: boolean;
    score: number;
    channel: string;
    date: string;
  }>;
  adaptive: {
    enabled: boolean;
    sales: { level: string; hint: string };
    interview: { level: string; hint: string };
  } | null;
}

const EMPTY_DASHBOARD: DashboardResponse = {
  dbConfigured: true,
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
  methodologyMastery: METHODOLOGIES.map((m) => ({ code: m.code, label: m.formula, score: null, sessions: 0 })),
  weakTopics: [],
  activeSessions: [],
  recentSessions: [],
  adaptive: null,
};

export function DashboardView() {
  const [data, setData] = useState<DashboardResponse>(EMPTY_DASHBOARD);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/analytics/dashboard")
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!active || !payload) return;
        setData(payload);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const { kpis } = data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Аналитика и быстрый старт"
        title="Рабочий кабинет CALIBR"
        description="Отслеживайте объективный рост навыков по 100-балльной шкале, закрывайте слабые темы и запускайте целевые тренировки по продажам и собеседованиям."
        actions={
          <>
            <Link href="/mistakes">
              <Button variant="secondary" size="md">
                <RotateCcw className="h-4 w-4" />
                Повторить ошибки ({kpis.openMistakes})
              </Button>
            </Link>
            <Link href="/sales?exam=1">
              <Button variant="outline" size="md">
                <Clock className="h-4 w-4" />
                Режим экзамена
              </Button>
            </Link>
          </>
        }
      />

      {!loading && data.dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <div>
            <span className="font-semibold">База данных не подключена:</span> добавьте бесплатную строку подключения
            Neon Postgres в <code className="font-mono">.env.local</code> (<code className="font-mono">DATABASE_URL</code>)
            и выполните <code className="font-mono">npm run db:push</code>, чтобы сохранять статистику, историю и
            прогресс.
          </div>
        </div>
      )}

      {/* Active Unfinished Sessions */}
      {data.activeSessions.length > 0 && (
        <Card subtle className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-[var(--text-primary)]">Незавершённые тренировки</span>
            <span className="text-[11px] text-[var(--text-tertiary)]">Контекст сохранён — можно продолжить</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {data.activeSessions.map((s) => (
              <Link
                key={s.id}
                href={`/session/${s.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 hover:border-[var(--accent)] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="accent" mono>
                      {s.tag}
                    </Badge>
                    {s.isExam && <Badge tone="mid">Экзамен</Badge>}
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold text-[var(--text-primary)]">{s.title}</div>
                  <div className="text-[11px] text-[var(--text-tertiary)]">
                    Шаг {s.currentTurn}/{s.totalTurns}
                  </div>
                </div>
                <Play className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Two Primary Track Launchers */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="group relative overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col justify-between h-full gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge tone="accent" mono>
                    12 МЕТОДИК
                  </Badge>
                  <Badge tone="neutral">4 характера клиента</Badge>
                </div>
                <h3 className="text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Тренажёр продаж и маркетинга
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)] max-w-md">
                  PAS, AIDA, BAB, 4P, 4U, FAB, ACCA, PASTOR, QUEST, SLAP, STAR, HSO. Симуляции диалогов, отработка
                  возражений, продающие тексты и презентации с разбором каждого этапа методики.
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Адаптивный уровень:</span>
                <span className="font-mono font-semibold uppercase text-[var(--text-primary)]">
                  {data.adaptive?.sales.level || "middle"}
                </span>
              </div>
              <Link href="/sales">
                <Button variant="primary" size="sm">
                  Настроить тренировку
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        <Card className="group relative overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col justify-between h-full gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Badge tone="accent" mono>
                    5 ФОРМАТОВ
                  </Badge>
                  <Badge tone="neutral">Разбор вакансии</Badge>
                </div>
                <h3 className="text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                  Подготовка к собеседованиям
                </h3>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)] max-w-md">
                  Свободный ответ, тестирование, реалистичное интервью с уточняющими вопросами, практические кейсы и
                  поиск ошибок в коде или решениях. Вставьте вакансию для индивидуального интервью.
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent)]">
                <Briefcase className="h-5 w-5" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Адаптивный уровень:</span>
                <span className="font-mono font-semibold uppercase text-[var(--text-primary)]">
                  {data.adaptive?.interview.level || "middle"}
                </span>
              </div>
              <Link href="/interviews">
                <Button variant="primary" size="sm">
                  Перейти к интервью
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)]">Средний балл</div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
                {kpis.totalCompleted > 0 ? kpis.avgScore : "—"}
              </span>
              {kpis.totalCompleted >= 2 && kpis.deltaScore !== 0 && (
                <span
                  className="font-mono text-xs font-medium"
                  style={{ color: kpis.deltaScore > 0 ? "var(--score-high)" : "var(--score-low)" }}
                >
                  {kpis.deltaScore > 0 ? `+${kpis.deltaScore}` : kpis.deltaScore}
                </span>
              )}
            </div>
            <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">по завершённым сессиям</div>
          </div>
          <ScoreRing score={kpis.avgScore} size={52} strokeWidth={4.5} />
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Сессий завершено</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--text-tertiary)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {kpis.totalCompleted}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">
            {kpis.salesCompleted} продаж · {kpis.interviewCompleted} интервью
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Серия дней</span>
            <Flame className="h-4 w-4 text-[var(--score-mid)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {kpis.streakCurrent}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">дн. подряд</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Лучшая серия: {kpis.streakBest} дн.</div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Слабые темы</span>
            <RotateCcw className="h-4 w-4 text-[var(--score-low)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {kpis.openMistakes}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">на повторении</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Цель закрытия: ≥ 80/100</div>
        </Card>
      </div>

      {/* Real Charts */}
      <DashboardCharts progressSeries={data.progressSeries} radarSeries={data.radarSeries} />

      {/* 12 Methodologies Matrix + Weak Topics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Освоенность 12 методик продаж и маркетинга</CardTitle>
              <CardDescription>Нажмите на методику, чтобы запустить целевую отработку</CardDescription>
            </div>
            <Link href="/knowledge">
              <Button variant="ghost" size="sm">
                <BookOpen className="h-3.5 w-3.5" />
                База знаний
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {data.methodologyMastery.map((item) => (
                <Link
                  key={item.code}
                  href={`/sales?methodology=${item.code}`}
                  className="group rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-surface)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                      {item.code}
                    </span>
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                      {item.score !== null ? item.score : "—"}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[10px] text-[var(--text-tertiary)]" title={item.label}>
                    {item.label}
                  </div>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${item.score ?? 0}%`,
                        backgroundColor:
                          (item.score ?? 0) >= 80
                            ? "var(--score-high)"
                            : (item.score ?? 0) >= 65
                              ? "var(--accent)"
                              : "var(--score-mid)",
                      }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Очередь повторения</CardTitle>
                <CardDescription>Темы с оценкой ниже 70 баллов</CardDescription>
              </div>
              <Link href="/mistakes" className="text-xs font-medium text-[var(--accent)] hover:underline">
                Все
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {data.weakTopics.length === 0 ? (
                <p className="text-xs text-[var(--text-tertiary)] py-3">
                  Слабые темы появятся автоматически, если какой-либо ответ наберёт менее 70/100.
                </p>
              ) : (
                data.weakTopics.map((item) => (
                  <Link
                    key={item.id}
                    href="/mistakes"
                    className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--text-primary)] leading-snug">{item.topic}</div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
                        <span>{item.track === "sales" ? "Продажи" : "Собеседования"}</span>
                        <span>·</span>
                        <span>Попыток: {item.attempts}</span>
                      </div>
                    </div>
                    <ScoreBadge score={item.score} className="shrink-0" />
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card subtle className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent)]">
                <Send className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  Telegram-бот и Resume Gap API
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  Тренируйтесь по кнопкам прямо в Telegram или передавайте пробелы резюме через открытое API.
                </p>
                <Link
                  href="/integrations"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                >
                  Открыть интеграции
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Sessions */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Последние тренировки</CardTitle>
            <CardDescription>История прохождений с быстрым переходом к детальному разбору</CardDescription>
          </div>
          <Link href="/history">
            <Button variant="ghost" size="sm">
              Вся история
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentSessions.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Завершённых тренировок пока нет. Выберите направление выше и пройдите первую сессию.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                    <th className="py-2.5 pr-4">Тренировка</th>
                    <th className="py-2.5 px-3">Направление</th>
                    <th className="py-2.5 px-3">Фокус</th>
                    <th className="py-2.5 px-3">Уровень</th>
                    <th className="py-2.5 px-3 text-right">Оценка</th>
                    <th className="py-2.5 pl-3 text-right">Дата</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
                  {data.recentSessions.map((session) => (
                    <tr key={session.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                      <td className="py-3 pr-4">
                        <Link
                          href={`/history/${session.id}`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                        >
                          {session.title}
                        </Link>
                        {session.subtitle && <div className="text-[11px] text-[var(--text-tertiary)]">{session.subtitle}</div>}
                      </td>
                      <td className="py-3 px-3 text-xs text-[var(--text-secondary)]">
                        {session.track === "sales" ? "Продажи" : "Собеседования"}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <Badge tone="neutral" mono>
                            {session.methodology || session.format}
                          </Badge>
                          {session.isExam && <Badge tone="mid">Экзамен</Badge>}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[var(--text-secondary)]">{session.difficulty}</td>
                      <td className="py-3 px-3 text-right">
                        <ScoreBadge score={session.score} />
                      </td>
                      <td className="py-3 pl-3 text-right text-xs text-[var(--text-tertiary)] whitespace-nowrap">
                        {new Date(session.date).toLocaleDateString("ru-RU", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
