"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  RotateCcw,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  Clock,
  Trash2,
  AlertCircle,
  Database,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { ScoreBadge } from "@/components/ui/ScoreRing";
import { EmptyState } from "@/components/ui/EmptyState";

interface MistakeRecord {
  id: string;
  track: "sales" | "interview";
  topicKey: string;
  topicLabel: string;
  format: string;
  methodology: string | null;
  persona: string | null;
  specialization: string | null;
  promptSnapshot: string;
  userAnswerSnapshot: string;
  improvedAnswer: string;
  firstScore: number;
  lastScore: number;
  bestScore: number;
  attempts: number;
  status: "open" | "in_progress" | "mastered";
  nextReviewAt: string;
}

function formatDue(iso: string, status: string): string {
  if (status === "mastered") return "Закрыто · ≥ 80";
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return "Повторить сегодня";
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return days <= 1 ? "Повторить завтра" : `Через ${days} дн.`;
}

export function MistakesView() {
  const router = useRouter();
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<"active" | "mastered" | "all">("active");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/mistakes")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDbConfigured(Boolean(data.dbConfigured));
        if (Array.isArray(data.mistakes)) {
          setMistakes(data.mistakes);
          if (data.mistakes[0]) setExpandedId(data.mistakes[0].id);
        }
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить очередь ошибок.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRetake = async (item: MistakeRecord) => {
    setError(null);
    setLaunchingId(item.id);
    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: item.track,
          format: item.format || (item.track === "sales" ? "objections" : "free_answer"),
          methodology: item.methodology || undefined,
          clientPersona: item.persona || undefined,
          specialization: item.specialization || undefined,
          difficulty: "adaptive",
          totalTurns: 3,
          customContext: `Целевая работа над ошибкой.\nСлабая тема: ${item.topicLabel}\nПредыдущий проблемный вопрос: ${item.promptSnapshot}\nПредыдущий балл: ${item.lastScore}/100. Проверь, что пользователь исправил прошлые недочёты.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить пересдачу.");
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при запуске пересдачи.");
    } finally {
      setLaunchingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/mistakes/${id}`, { method: "DELETE" });
    if (res.ok) {
      setMistakes((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const activeItems = mistakes.filter((m) => m.status !== "mastered");
  const masteredItems = mistakes.filter((m) => m.status === "mastered");
  const avgDelta =
    mistakes.length > 0
      ? Math.round((mistakes.reduce((sum, m) => sum + (m.bestScore - m.firstScore), 0) / mistakes.length) * 10) / 10
      : 0;

  const filtered = mistakes.filter((m) => {
    if (tab === "active") return m.status !== "mastered";
    if (tab === "mastered") return m.status === "mastered";
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Закрепление слабых зон"
        title="Работа над ошибками и повторение"
        description="Ответы с оценкой ниже 70/100 автоматически попадают в очередь интервального повторения. Тема закрывается, когда вы повторно проходите её на ≥ 80 баллов."
        actions={
          activeItems[0] ? (
            <Button
              variant="primary"
              size="md"
              loading={launchingId === activeItems[0].id}
              onClick={() => void handleRetake(activeItems[0])}
            >
              <RotateCcw className="h-4 w-4" />
              Начать спринт повторения
            </Button>
          ) : undefined
        }
      />

      {dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <span>Подключите `DATABASE_URL` в `.env.local` и выполните `npm run db:push` для хранения очереди ошибок.</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">На повторении</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--score-low)]">{activeItems.length}</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Оценка ниже 70/100</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Закрыто тем</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--score-high)]">{masteredItems.length}</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Достигнуто ≥ 80/100</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Средний прирост</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--accent)]">
            {avgDelta >= 0 ? `+${avgDelta}` : avgDelta}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">баллов после повтора</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Порог закрытия</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--text-primary)]">80+</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">по 100-балльной шкале</div>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "active", label: "К повторению", count: activeItems.length },
          { value: "mastered", label: "Закрытые", count: masteredItems.length },
          { value: "all", label: "Все", count: mistakes.length },
        ]}
      />

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          <div className="h-24 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={tab === "active" ? "Открытых ошибок пока нет" : "Записей пока нет"}
          description="После прохождения тренировок любые ответы с оценкой ниже 70/100 автоматически появятся здесь с эталонным вариантом для пересдачи."
          action={
            <div className="flex gap-2">
              <Link href="/sales">
                <Button variant="primary" size="sm">
                  Тренажёр продаж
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
          {filtered.map((item) => {
            const expanded = expandedId === item.id;
            const delta = item.bestScore - item.firstScore;
            return (
              <Card key={item.id}>
                <CardHeader className="flex-col sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={item.status === "mastered" ? "high" : "mid"}>
                        {item.status === "mastered" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {formatDue(item.nextReviewAt, item.status)}
                      </Badge>
                      <Badge tone="neutral" mono>
                        {item.methodology || item.format}
                      </Badge>
                      <span className="text-[11px] text-[var(--text-tertiary)]">
                        {item.track === "sales" ? "Продажи" : "Собеседования"} · Попыток: {item.attempts}
                      </span>
                    </div>
                    <CardTitle>{item.topicLabel}</CardTitle>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-[11px] text-[var(--text-tertiary)]">Было:</span>
                      <ScoreBadge score={item.firstScore} />
                      <span className="text-[var(--text-tertiary)]">→</span>
                      <ScoreBadge score={item.bestScore} />
                      {delta > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-[var(--score-high)]">+{delta}</span>
                      )}
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setExpandedId(expanded ? null : item.id)}>
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      Разбор
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={launchingId === item.id}
                      onClick={() => void handleRetake(item)}
                    >
                      Пересдать
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => void handleDelete(item.id)} title="Удалить">
                      <Trash2 className="h-3.5 w-3.5 text-[var(--text-tertiary)]" />
                    </Button>
                  </div>
                </CardHeader>

                {expanded && (
                  <CardContent className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">Исходная ситуация: </span>
                      {item.promptSnapshot}
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-low-soft)]/50 p-3.5 space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--score-low)]">Ваш прошлый ответ</div>
                        <p className="text-xs leading-relaxed text-[var(--text-primary)]">{item.userAnswerSnapshot}</p>
                      </div>
                      <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5 space-y-1">
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)]">
                          <Sparkles className="h-3 w-3" />
                          Эталонный вариант AI
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-primary)]">{item.improvedAnswer}</p>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
