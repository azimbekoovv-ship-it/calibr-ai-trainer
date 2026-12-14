"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ArrowRight, Clock, History, Send, Globe } from "lucide-react";
import { METHODOLOGIES } from "@/data/methodologies";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { ScoreBadge } from "@/components/ui/ScoreRing";
import { EmptyState } from "@/components/ui/EmptyState";

export interface HistorySessionRecord {
  id: string;
  title: string;
  track: "sales" | "interview";
  channel: "web" | "telegram";
  formatLabel: string;
  methodology?: string;
  subtitle: string;
  difficulty: string;
  isExam: boolean;
  score: number;
  turns: number;
  dateLabel: string;
  strengths: string[];
  weaknesses: string[];
}

export const PREVIEW_HISTORY_SESSIONS: HistorySessionRecord[] = [
  {
    id: "preview-sales-pas",
    title: "Отработка возражений · B2B SaaS CRM",
    track: "sales",
    channel: "web",
    formatLabel: "Отработка возражений",
    methodology: "PAS",
    subtitle: "Скептичный клиент · Чек 120 000 ₽/мес",
    difficulty: "Middle",
    isExam: false,
    score: 86,
    turns: 4,
    dateLabel: "14 дек, 18:40",
    strengths: ["Чётко оцифрована стоимость потери лидов", "Сильный, безопасный CTA на 20-минутный аудит"],
    weaknesses: ["Во 2-м ходу можно быстрее снять возражение по срокам внедрения"],
  },
  {
    id: "preview-interview-fe",
    title: "Симуляция интервью · Senior Frontend Engineer",
    track: "interview",
    channel: "web",
    formatLabel: "Симуляция с уточнениями",
    subtitle: "По вакансии FinPay · Next.js / React 19 / CWV",
    difficulty: "Senior",
    isExam: true,
    score: 79,
    turns: 5,
    dateLabel: "13 дек, 21:15",
    strengths: ["Уверенная архитектура кэширования и stale-while-revalidate", "Чёткие метрики LCP/INP"],
    weaknesses: ["Недостаточно глубоко раскрыт circuit breaker при деградации API"],
  },
  {
    id: "preview-sales-pastor",
    title: "Продающий текст лендинга · EdTech",
    track: "sales",
    channel: "telegram",
    formatLabel: "Продающий текст",
    methodology: "PASTOR",
    subtitle: "Сомневающийся клиент · Курс по SQL-аналитике",
    difficulty: "Middle",
    isExam: false,
    score: 61,
    turns: 3,
    dateLabel: "12 дек, 14:20",
    strengths: ["Понятный оффер и прозрачные условия"],
    weaknesses: ["Пропущен блок Amplify и живой клиентский кейс на этапе Story"],
  },
  {
    id: "preview-interview-bugfix",
    title: "Поиск и исправление ошибок · React & SQL",
    track: "interview",
    channel: "web",
    formatLabel: "Поиск ошибок",
    subtitle: "Fullstack Engineer · Race condition и индексы",
    difficulty: "Middle",
    isExam: false,
    score: 74,
    turns: 3,
    dateLabel: "11 дек, 19:05",
    strengths: ["Точно найден отсутствующий индекс по (user_id, created_at)"],
    weaknesses: ["Не упомянут AbortController для предотвращения race condition"],
  },
  {
    id: "preview-sales-4p",
    title: "Презентация фулфилмента для маркетплейсов",
    track: "sales",
    channel: "web",
    formatLabel: "Презентация",
    methodology: "4P",
    subtitle: "Агрессивный клиент · Защита цены и SLA",
    difficulty: "Senior",
    isExam: true,
    score: 83,
    turns: 4,
    dateLabel: "09 дек, 16:50",
    strengths: ["Спокойная позиция без необоснованной скидки", "Сильный блок Prove со ссылкой на SLA"],
    weaknesses: ["Можно усилить финальный Push ограниченным слотом на расчёт"],
  },
];

export function HistoryListView() {
  const [track, setTrack] = useState<"all" | "sales" | "interview">("all");
  const [query, setQuery] = useState("");
  const [methodology, setMethodology] = useState("all");
  const [examOnly, setExamOnly] = useState(false);
  const [scoreRange, setScoreRange] = useState<"all" | "high" | "mid" | "low">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PREVIEW_HISTORY_SESSIONS.filter((s) => {
      if (track !== "all" && s.track !== track) return false;
      if (examOnly && !s.isExam) return false;
      if (methodology !== "all" && s.methodology !== methodology) return false;
      if (scoreRange === "high" && s.score < 80) return false;
      if (scoreRange === "mid" && (s.score < 60 || s.score >= 80)) return false;
      if (scoreRange === "low" && s.score >= 60) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.formatLabel.toLowerCase().includes(q) ||
        (s.methodology?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [track, query, methodology, examOnly, scoreRange]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Архив результатов"
        title="История тренировок"
        description="Все завершённые сессии из веб-тренажёра и Telegram-бота с фильтрами, оценками 0–100 и полным разбором каждого шага."
        actions={
          <Tabs
            value={track}
            onChange={setTrack}
            options={[
              { value: "all", label: "Все", count: PREVIEW_HISTORY_SESSIONS.length },
              {
                value: "sales",
                label: "Продажи",
                count: PREVIEW_HISTORY_SESSIONS.filter((s) => s.track === "sales").length,
              },
              {
                value: "interview",
                label: "Собеседования",
                count: PREVIEW_HISTORY_SESSIONS.filter((s) => s.track === "interview").length,
              },
            ]}
          />
        }
      />

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 items-center">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по теме, вакансии, методике..."
              className="pl-9"
            />
          </div>

          <div className="lg:col-span-3">
            <Select value={methodology} onChange={(e) => setMethodology(e.target.value)}>
              <option value="all">Все методики</option>
              {METHODOLOGIES.map((m) => (
                <option key={m.code} value={m.code}>
                  Методика {m.code}
                </option>
              ))}
            </Select>
          </div>

          <div className="lg:col-span-3">
            <Select
              value={scoreRange}
              onChange={(e) => setScoreRange(e.target.value as "all" | "high" | "mid" | "low")}
            >
              <option value="all">Любой балл</option>
              <option value="high">Высокий (80–100)</option>
              <option value="mid">Средний (60–79)</option>
              <option value="low">Ниже 60 (слабые)</option>
            </Select>
          </div>

          <label className="lg:col-span-2 flex items-center gap-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer justify-start lg:justify-end">
            <input
              type="checkbox"
              checked={examOnly}
              onChange={(e) => setExamOnly(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
            />
            Только экзамены
          </label>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="Тренировки не найдены"
          description="Попробуйте ослабить фильтры или запустите новую тренировку."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTrack("all");
                setQuery("");
                setMethodology("all");
                setScoreRange("all");
                setExamOnly(false);
              }}
            >
              Сбросить фильтры
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((session) => (
            <Card key={session.id} interactive>
              <CardContent className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={session.track === "sales" ? "accent" : "neutral"}>
                      {session.track === "sales" ? "Продажи" : "Собеседование"}
                    </Badge>
                    {session.methodology && (
                      <Badge tone="outline" mono>
                        {session.methodology}
                      </Badge>
                    )}
                    <Badge tone="neutral">{session.formatLabel}</Badge>
                    {session.isExam && (
                      <Badge tone="mid">
                        <Clock className="h-3 w-3" />
                        Экзамен
                      </Badge>
                    )}
                    <Badge tone="neutral">
                      {session.channel === "telegram" ? (
                        <Send className="h-2.5 w-2.5" />
                      ) : (
                        <Globe className="h-2.5 w-2.5" />
                      )}
                      {session.channel === "telegram" ? "Telegram" : "Web"}
                    </Badge>
                  </div>

                  <Link
                    href={`/history/${session.id}`}
                    className="block text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                  >
                    {session.title}
                  </Link>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {session.subtitle} · Уровень: <span className="font-mono">{session.difficulty}</span> ·{" "}
                    {session.turns} шагов
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-right">
                    <ScoreBadge score={session.score} />
                    <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">{session.dateLabel}</div>
                  </div>
                  <Link href={`/history/${session.id}`}>
                    <Button variant="secondary" size="sm">
                      Разбор
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
