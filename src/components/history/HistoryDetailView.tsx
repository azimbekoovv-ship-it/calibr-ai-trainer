"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Printer,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  User,
  Bot,
  Loader2,
  AlertCircle,
  FileJson,
} from "lucide-react";
import type { SessionPlanJson, SessionSummaryJson } from "@/db/schema";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreBadge, ScoreRing } from "@/components/ui/ScoreRing";

interface HistoryDetailData {
  session: {
    id: string;
    track: "sales" | "interview";
    channel: string;
    format: string;
    methodology: string | null;
    domain: string | null;
    specialization: string | null;
    difficulty: string;
    isExam: boolean;
    overallScore: number | null;
    totalTurns: number;
    startedAt: string;
    completedAt: string | null;
    sessionPlanJson: SessionPlanJson;
    summaryJson: SessionSummaryJson | null;
  };
  messages: Array<{
    id: string;
    turnNumber: number;
    role: string;
    content: string;
  }>;
  evaluations: Array<{
    id: string;
    turnNumber: number;
    score: number;
    strengthsJson: string[];
    weaknessesJson: string[];
    recommendationsJson: string[];
    improvedAnswer: string;
  }>;
}

export function HistoryDetailView({ sessionId }: { sessionId: string }) {
  const [data, setData] = useState<HistoryDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/history/${sessionId}`)
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (!active) return;
        if (!ok) {
          setError(body.error || "Тренировка не найдена.");
          return;
        }
        setData(body);
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить разбор тренировки.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-xs text-[var(--text-secondary)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
        <span>Загружаю разбор тренировки...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-8 text-center space-y-4">
        <AlertCircle className="mx-auto h-8 w-8 text-[var(--score-low)]" />
        <div className="text-sm font-semibold text-[var(--text-primary)]">{error || "Запись не найдена"}</div>
        <Link href="/history">
          <Button variant="secondary" size="sm">
            Вернуться к истории
          </Button>
        </Link>
      </Card>
    );
  }

  const { session, messages, evaluations } = data;
  const dateLabel = new Date(session.completedAt || session.startedAt).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  const turns = Array.from(new Set(messages.map((m) => m.turnNumber))).sort((a, b) => a - b);

  const handleExportMarkdown = () => {
    const md = [
      `# Отчёт тренировки CALIBR — ${session.sessionPlanJson.title}`,
      `- Направление: ${session.track === "sales" ? "Продажи и маркетинг" : "Собеседования"}`,
      `- Формат: ${session.format}`,
      session.methodology ? `- Методика: ${session.methodology}` : "",
      `- Итоговая оценка: ${session.overallScore ?? 0}/100`,
      `- Дата: ${dateLabel}`,
      "",
      ...(session.summaryJson
        ? [
            "## Итоговый вердикт",
            session.summaryJson.verdict,
            "",
            "## Сильные стороны",
            ...session.summaryJson.strengths.map((s) => `- ${s}`),
            "",
            "## Зоны роста",
            ...session.summaryJson.weaknesses.map((w) => `- ${w}`),
            "",
          ]
        : []),
      "## Ход сессии",
      ...turns.flatMap((turnNum) => {
        const prompt = messages.find((m) => m.turnNumber === turnNum && m.role === "assistant");
        const answer = messages.find((m) => m.turnNumber === turnNum && m.role === "user");
        const ev = evaluations.find((e) => e.turnNumber === turnNum);
        return [
          `### Шаг ${turnNum}${ev ? ` (${ev.score}/100)` : ""}`,
          prompt ? `**Задание:** ${prompt.content}` : "",
          answer ? `**Ваш ответ:** ${answer.content}` : "",
          ev ? `**Улучшенный вариант:** ${ev.improvedAnswer}` : "",
          "",
        ];
      }),
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `calibr-report-${session.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `calibr-report-${session.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow={`Разбор сессии · ${dateLabel}`}
        title={session.sessionPlanJson.title}
        description={session.sessionPlanJson.contextSummary}
        actions={
          <>
            <Link href="/history">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                К истории
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
              <Download className="h-3.5 w-3.5" />
              Markdown
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportJson}>
              <FileJson className="h-3.5 w-3.5" />
              JSON
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Печать
            </Button>
            <Link
              href={session.track === "sales" ? `/sales?methodology=${session.methodology ?? "PAS"}` : "/interviews"}
            >
              <Button variant="primary" size="sm">
                <RotateCcw className="h-3.5 w-3.5" />
                Повторить
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 flex items-center gap-4">
          <ScoreRing score={session.overallScore ?? 0} size={78} strokeWidth={6} />
          <div className="space-y-1">
            <div className="flex flex-wrap gap-1.5">
              {session.methodology && (
                <Badge tone="accent" mono>
                  {session.methodology}
                </Badge>
              )}
              {session.isExam && <Badge tone="mid">Экзамен</Badge>}
            </div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Итоговый балл сессии</div>
            <p className="text-xs text-[var(--text-secondary)]">
              Уровень: {session.difficulty} · Канал: {session.channel === "telegram" ? "Telegram" : "Web"}
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-high)] mb-2">
            <CheckCircle2 className="h-4 w-4" />
            Сильные стороны
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {(session.summaryJson?.strengths ?? ["Нет сводных данных"]).map((s) => (
              <li key={s} className="leading-relaxed">
                • {s}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-mid)] mb-2">
            <AlertTriangle className="h-4 w-4" />
            Точки усиления
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {(session.summaryJson?.weaknesses ?? ["Нет сводных данных"]).map((w) => (
              <li key={w} className="leading-relaxed">
                • {w}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Пошаговый разбор диалога
        </h3>
        {turns.map((turnNum) => {
          const prompt = messages.find((m) => m.turnNumber === turnNum && m.role === "assistant");
          const answer = messages.find((m) => m.turnNumber === turnNum && m.role === "user");
          const ev = evaluations.find((e) => e.turnNumber === turnNum);

          return (
            <Card key={turnNum}>
              <CardHeader>
                <div>
                  <CardTitle>Шаг {turnNum}</CardTitle>
                  <CardDescription>Контекст задания, ваш ответ и эталонная версия AI</CardDescription>
                </div>
                {ev && <ScoreBadge score={ev.score} />}
              </CardHeader>
              <CardContent className="space-y-3">
                {prompt && (
                  <div className="flex gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5">
                    <Bot className="h-4 w-4 shrink-0 text-[var(--text-secondary)] mt-0.5" />
                    <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                      {prompt.content}
                    </p>
                  </div>
                )}

                {answer && (
                  <div className="flex gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                    <User className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Ваш ответ</div>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                        {answer.content}
                      </p>
                    </div>
                  </div>
                )}

                {ev && (
                  <div className="flex gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5">
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-[var(--accent)]">
                        Улучшенный вариант (95+/100)
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                        {ev.improvedAnswer}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
