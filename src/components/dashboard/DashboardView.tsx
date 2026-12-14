"use client";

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
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreBadge, ScoreRing } from "@/components/ui/ScoreRing";
import { DashboardCharts } from "./DashboardCharts";

const METHODOLOGY_MASTERY = [
  { code: "PAS", label: "Problem · Agitate · Solve", score: 88 },
  { code: "AIDA", label: "Attention · Interest · Desire · Action", score: 84 },
  { code: "BAB", label: "Before · After · Bridge", score: 79 },
  { code: "4P", label: "Picture · Promise · Prove · Push", score: 74 },
  { code: "4U", label: "Useful · Urgent · Unique · Ultra-specific", score: 81 },
  { code: "FAB", label: "Features · Advantages · Benefits", score: 86 },
  { code: "ACCA", label: "Awareness · Comprehension · Conviction · Action", score: 64 },
  { code: "PASTOR", label: "Problem · Amplify · Story · Transform · Offer · Response", score: 61 },
  { code: "QUEST", label: "Qualify · Understand · Educate · Stimulate · Transition", score: 72 },
  { code: "SLAP", label: "Stop · Look · Act · Purchase", score: 68 },
  { code: "STAR", label: "Situation · Task · Action · Result", score: 91 },
  { code: "HSO", label: "Hook · Story · Offer", score: 76 },
];

const WEAK_TOPICS = [
  {
    id: "m1",
    topic: "PASTOR: усиление боли без давления",
    track: "Продажи",
    score: 61,
    attempts: 2,
  },
  {
    id: "m2",
    topic: "Поиск ошибок в асинхронном коде (Race Condition)",
    track: "Собеседования",
    score: 58,
    attempts: 1,
  },
  {
    id: "m3",
    topic: "Отработка «дорого» с агрессивным клиентом",
    track: "Продажи",
    score: 64,
    attempts: 2,
  },
];

const RECENT_SESSIONS = [
  {
    id: "preview-sales-pas",
    title: "Отработка возражений · B2B SaaS",
    track: "Продажи",
    tag: "PAS",
    persona: "Скептичный клиент",
    difficulty: "Middle",
    exam: false,
    score: 86,
    date: "Сегодня, 18:40",
  },
  {
    id: "preview-interview-fe",
    title: "Симуляция интервью · Senior Frontend",
    track: "Собеседования",
    tag: "Симуляция",
    persona: "По вакансии",
    difficulty: "Senior",
    exam: true,
    score: 79,
    date: "Вчера, 21:15",
  },
  {
    id: "preview-sales-pastor",
    title: "Продающий текст лендинга · EdTech",
    track: "Продажи",
    tag: "PASTOR",
    persona: "Сомневающийся",
    difficulty: "Middle",
    exam: false,
    score: 61,
    date: "12 дек, 14:20",
  },
  {
    id: "preview-interview-bugfix",
    title: "Поиск ошибок · SQL и индексы",
    track: "Собеседования",
    tag: "Поиск ошибок",
    persona: "Backend",
    difficulty: "Middle",
    exam: false,
    score: 74,
    date: "11 дек, 19:05",
  },
];

export function DashboardView() {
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
                Повторить ошибки (3)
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
                <span className="font-mono font-semibold text-[var(--text-primary)]">Middle</span>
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
                <span className="font-mono font-semibold text-[var(--text-primary)]">Middle → Senior</span>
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
              <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">78</span>
              <span className="font-mono text-xs text-[var(--score-high)] font-medium">+6.4</span>
            </div>
            <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">за последние 14 дней</div>
          </div>
          <ScoreRing score={78} size={52} strokeWidth={4.5} />
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Сессий завершено</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--text-tertiary)]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">18</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">11 продаж · 7 интервью</div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Серия дней</span>
            <Flame className="h-4 w-4 text-[var(--score-mid)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">6</span>
            <span className="text-xs text-[var(--text-secondary)]">дней подряд</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Лучшая серия: 12 дней</div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Слабые темы</span>
            <RotateCcw className="h-4 w-4 text-[var(--score-low)]" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">3</span>
            <span className="text-xs text-[var(--text-secondary)]">на повторении</span>
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Цель закрытия: ≥ 80/100</div>
        </Card>
      </div>

      {/* Charts */}
      <DashboardCharts />

      {/* 12 Methodologies Matrix + Weak Topics / Plan */}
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
              {METHODOLOGY_MASTERY.map((item) => (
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
                      {item.score}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[10px] text-[var(--text-tertiary)]" title={item.label}>
                    {item.label}
                  </div>
                  <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${item.score}%`,
                        backgroundColor:
                          item.score >= 80
                            ? "var(--score-high)"
                            : item.score >= 65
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
              {WEAK_TOPICS.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[var(--text-primary)] leading-snug">{item.topic}</div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
                      <span>{item.track}</span>
                      <span>·</span>
                      <span>Попыток: {item.attempts}</span>
                    </div>
                  </div>
                  <ScoreBadge score={item.score} className="shrink-0" />
                </div>
              ))}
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
                {RECENT_SESSIONS.map((session) => (
                  <tr key={session.id} className="hover:bg-[var(--bg-subtle)]/50 transition-colors">
                    <td className="py-3 pr-4">
                      <Link
                        href={`/history/${session.id}`}
                        className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                      >
                        {session.title}
                      </Link>
                      <div className="text-[11px] text-[var(--text-tertiary)]">{session.persona}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text-secondary)]">{session.track}</td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <Badge tone="neutral" mono>
                          {session.tag}
                        </Badge>
                        {session.exam && <Badge tone="mid">Экзамен</Badge>}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[var(--text-secondary)]">{session.difficulty}</td>
                    <td className="py-3 px-3 text-right">
                      <ScoreBadge score={session.score} />
                    </td>
                    <td className="py-3 pl-3 text-right text-xs text-[var(--text-tertiary)] whitespace-nowrap">
                      {session.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
