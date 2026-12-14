"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, XCircle, Copy, Check, Lock, Sparkles, ThumbsUp, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export interface CriterionScore {
  name: string;
  score: number;
  maxScore: number;
  comment: string;
}

export interface MethodologyStepCheck {
  step: string;
  status: "done" | "partial" | "missed";
  comment: string;
}

export interface TurnEvaluation {
  score: number;
  criteria: CriterionScore[];
  methodologyCheck?: MethodologyStepCheck[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  improvedAnswer: string;
  providerLabel?: string;
}

export function EvaluationPanel({
  evaluation,
  isExamLocked,
  methodologyCode,
}: {
  evaluation: TurnEvaluation | null;
  isExamLocked: boolean;
  methodologyCode?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!evaluation) return;
    try {
      await navigator.clipboard.writeText(evaluation.improvedAnswer);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (isExamLocked) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--score-mid-soft)] text-[var(--score-mid)]">
            <Lock className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Разбор скрыт в режиме экзамена</h3>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
            Подсказки, промежуточные баллы и эталонные формулировки откроются сразу после завершения экзамена или
            истечения таймера.
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!evaluation) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent)]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Здесь появится AI-разбор ответа</h3>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
            Отправьте первый ответ текстом или голосом — система оценит его по 100-балльной шкале, проверит критерии и
            покажет улучшенный вариант.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Оценка последнего ответа</CardTitle>
            <CardDescription>Объективный разбор по 4 взвешенным критериям</CardDescription>
          </div>
          {evaluation.providerLabel && (
            <Badge tone="neutral" mono>
              {evaluation.providerLabel}
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5">
            <ScoreRing score={evaluation.score} size={70} strokeWidth={5.5} />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {evaluation.score >= 80
                  ? "Сильный, структурированный ответ"
                  : evaluation.score >= 60
                    ? "Хорошая база, есть точки усиления"
                    : "Нужна доработка структуры и аргументов"}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {evaluation.score < 70
                  ? "Тема будет автоматически добавлена в «Работу над ошибками» для повторного закрепления."
                  : "Результат засчитывается в прогресс адаптивной сложности."}
              </p>
            </div>
          </div>

          {/* Criteria breakdown */}
          <div className="space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Разбивка по критериям
            </div>
            {evaluation.criteria.map((c) => {
              const pct = Math.round((c.score / c.maxScore) * 100);
              return (
                <div key={c.name} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{c.name}</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--text-secondary)]">
                      {c.score}/{c.maxScore}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct >= 80 ? "var(--score-high)" : pct >= 55 ? "var(--accent)" : "var(--score-low)",
                      }}
                    />
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--text-secondary)]">{c.comment}</p>
                </div>
              );
            })}
          </div>

          {/* Methodology Compliance Check */}
          {evaluation.methodologyCheck && evaluation.methodologyCheck.length > 0 && (
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Проверка методики {methodologyCode}
                </span>
              </div>
              <div className="space-y-1.5">
                {evaluation.methodologyCheck.map((item) => {
                  const Icon =
                    item.status === "done"
                      ? CheckCircle2
                      : item.status === "partial"
                        ? AlertCircle
                        : XCircle;
                  const toneColor =
                    item.status === "done"
                      ? "text-[var(--score-high)]"
                      : item.status === "partial"
                        ? "text-[var(--score-mid)]"
                        : "text-[var(--score-low)]";

                  return (
                    <div
                      key={item.step}
                      className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-2.5"
                    >
                      <Icon className={cn("h-4 w-4 shrink-0 mt-0.5", toneColor)} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                            {item.step}
                          </span>
                          <span className={cn("text-[10px] font-medium", toneColor)}>
                            {item.status === "done"
                              ? "Выполнено"
                              : item.status === "partial"
                                ? "Частично"
                                : "Пропущено"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">{item.comment}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--score-high)]">
                <ThumbsUp className="h-3.5 w-3.5" />
                Сильные стороны
              </div>
              <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                {evaluation.strengths.map((s) => (
                  <li key={s} className="leading-snug">
                    • {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--score-mid)]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Зоны роста
              </div>
              <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                {evaluation.weaknesses.map((w) => (
                  <li key={w} className="leading-snug">
                    • {w}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Recommendations */}
          <div className="border-t border-[var(--border-hairline)] pt-4">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Персональные рекомендации
            </div>
            <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
              {evaluation.recommendations.map((rec) => (
                <li key={rec} className="leading-relaxed">
                  → {rec}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Improved Model Answer */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Улучшенный вариант ответа</CardTitle>
            <CardDescription>Эталонная формулировка уровня 95+/100</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--score-high)]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Скопировано" : "Копировать"}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5 text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
            {evaluation.improvedAnswer}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
