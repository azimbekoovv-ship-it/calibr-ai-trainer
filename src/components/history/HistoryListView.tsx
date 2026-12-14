"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ArrowRight, Clock, History, Send, Globe, Database } from "lucide-react";
import { METHODOLOGIES, SALES_FORMATS, type SalesFormat } from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { ScoreBadge } from "@/components/ui/ScoreRing";
import { EmptyState } from "@/components/ui/EmptyState";

export interface HistorySessionItem {
  id: string;
  title: string;
  track: "sales" | "interview";
  channel: "web" | "telegram";
  format: string;
  methodology: string | null;
  domain: string | null;
  specialization: string | null;
  clientPersona: string | null;
  difficulty: string;
  isExam: boolean;
  status: string;
  score: number | null;
  turns: number;
  startedAt: string;
  completedAt: string | null;
}

function getFormatLabel(track: string, format: string): string {
  if (track === "sales") {
    return SALES_FORMATS.find((f) => f.id === (format as SalesFormat))?.label ?? format;
  }
  return INTERVIEW_FORMATS.find((f) => f.id === (format as InterviewFormat))?.label ?? format;
}

export function HistoryListView() {
  const [sessions, setSessions] = useState<HistorySessionItem[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  const [track, setTrack] = useState<"all" | "sales" | "interview">("all");
  const [query, setQuery] = useState("");
  const [methodology, setMethodology] = useState("all");
  const [examOnly, setExamOnly] = useState(false);
  const [scoreRange, setScoreRange] = useState<"all" | "high" | "mid" | "low">("all");

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      track,
      methodology,
      scoreRange,
      ...(examOnly ? { examOnly: "1" } : {}),
      ...(query.trim() ? { q: query.trim() } : {}),
    });

    fetch(`/api/history?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDbConfigured(Boolean(data.dbConfigured));
        if (Array.isArray(data.sessions)) {
          setSessions(data.sessions);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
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
        description="Все ваши сессии из веб-тренажёра и Telegram-бота с серверными фильтрами, оценками 0–100 и полным разбором каждого шага."
        actions={
          <Tabs
            value={track}
            onChange={setTrack}
            options={[
              { value: "all", label: "Все" },
              { value: "sales", label: "Продажи" },
              { value: "interview", label: "Собеседования" },
            ]}
          />
        }
      />

      {dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <span>Подключите `DATABASE_URL` в `.env.local` и выполните `npm run db:push` для сохранения истории.</span>
        </div>
      )}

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

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={History}
          title="Тренировки не найдены"
          description="Пройдите первую тренировку в разделе продаж или собеседований — она сразу появится здесь."
          action={
            <div className="flex gap-2">
              <Link href="/sales">
                <Button variant="primary" size="sm">
                  Продажи и маркетинг
                </Button>
              </Link>
              <Link href="/interviews">
                <Button variant="secondary" size="sm">
                  Собеседования
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const href = session.status === "active" ? `/session/${session.id}` : `/history/${session.id}`;
            return (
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
                      <Badge tone="neutral">{getFormatLabel(session.track, session.format)}</Badge>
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
                      {session.status === "active" && <Badge tone="accent">В процессе</Badge>}
                    </div>

                    <Link
                      href={href}
                      className="block text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                    >
                      {session.title}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {session.specialization || session.domain || "Тренировка"} · Уровень:{" "}
                      <span className="font-mono">{session.difficulty}</span> · {session.turns} шагов
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right">
                      {session.score !== null ? (
                        <ScoreBadge score={session.score} />
                      ) : (
                        <Badge tone="neutral">Не завершена</Badge>
                      )}
                      <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">
                        {new Date(session.completedAt || session.startedAt).toLocaleDateString("ru-RU", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <Link href={href}>
                      <Button variant="secondary" size="sm">
                        {session.status === "active" ? "Продолжить" : "Разбор"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
