"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Flag,
  Lightbulb,
  Send,
  User,
  Bot,
  Mic,
  CheckCircle2,
  Circle,
  RotateCcw,
  AlertCircle,
  Loader2,
  ThumbsUp,
  AlertTriangle,
} from "lucide-react";
import {
  METHODOLOGY_MAP,
  CLIENT_PERSONAS,
  SALES_FORMATS,
  type MethodologyCode,
  type ClientPersona,
  type SalesFormat,
} from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import type { SessionPlanJson, SessionSummaryJson } from "@/db/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Input";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { ExamTimer } from "./ExamTimer";
import { EvaluationPanel, type TurnEvaluation } from "./EvaluationPanel";
import { QuizView } from "./QuizView";
import { BugFixEditor } from "./BugFixEditor";
import { VoiceButton } from "./VoiceButton";
import { cn } from "@/lib/utils/cn";

interface SessionDto {
  id: string;
  track: "sales" | "interview";
  format: string;
  methodology: string | null;
  domain: string | null;
  specialization: string | null;
  clientPersona: string | null;
  difficulty: string;
  isAdaptive: boolean;
  isExam: boolean;
  remainingSeconds: number | null;
  status: string;
  currentTurn: number;
  totalTurns: number;
  overallScore: number | null;
  sessionPlanJson: SessionPlanJson;
  summaryJson: SessionSummaryJson | null;
}

interface MessageDto {
  id: string;
  turnNumber: number;
  role: "assistant" | "user" | "system";
  inputMode: "text" | "voice" | "quiz_choice";
  content: string;
}

interface EvaluationDto {
  id: string;
  turnNumber: number;
  score: number;
  criteriaJson: TurnEvaluation["criteria"];
  methodologyCheckJson: TurnEvaluation["methodologyCheck"] | null;
  strengthsJson: string[];
  weaknessesJson: string[];
  recommendationsJson: string[];
  improvedAnswer: string;
  aiProvider: string;
}

function mapEvaluation(e: EvaluationDto): TurnEvaluation {
  return {
    score: e.score,
    criteria: e.criteriaJson,
    methodologyCheck: e.methodologyCheckJson ?? undefined,
    strengths: e.strengthsJson,
    weaknesses: e.weaknessesJson,
    recommendations: e.recommendationsJson,
    improvedAnswer: e.improvedAnswer,
    providerLabel: e.aiProvider,
  };
}

export function SessionWorkspace({ sessionId }: { sessionId: string }) {
  const [session, setSession] = useState<SessionDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState("");
  const [draftUsedVoice, setDraftUsedVoice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const [hintLoading, setHintLoading] = useState(false);
  const [hintData, setHintData] = useState<{ hint: string; checklistTip: string } | null>(null);

  // Quiz step local UI
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [pendingNextTurn, setPendingNextTurn] = useState(false);

  const refreshSession = useCallback(async () => {
    const res = await fetch(`/api/training/sessions/${sessionId}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Не удалось загрузить тренировочную сессию.");
      return;
    }
    setError(null);
    setSession(data.session);
    setMessages(data.messages || []);
    setEvaluations(data.evaluations || []);
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/training/sessions/${sessionId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Не удалось загрузить тренировочную сессию.");
          return;
        }
        setSession(data.session);
        setMessages(data.messages || []);
        setEvaluations(data.evaluations || []);
      })
      .catch(() => {
        if (active) setError("Сетевая ошибка при загрузке сессии.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleFinish = useCallback(
    async (expired = false) => {
      if (!session || session.status !== "active" || finishing) return;
      setFinishing(true);
      setError(null);
      try {
        const res = await fetch(`/api/training/sessions/${session.id}/finish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expired }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Не удалось завершить тренировку.");
          return;
        }
        setSession((prev) =>
          prev
            ? {
                ...prev,
                status: data.session.status,
                overallScore: data.session.overallScore,
                summaryJson: data.summary,
              }
            : data.session
        );
        if (Array.isArray(data.evaluations)) {
          setEvaluations(data.evaluations);
        }
      } catch {
        setError("Сетевая ошибка при завершении сессии.");
      } finally {
        setFinishing(false);
      }
    },
    [session, finishing]
  );

  const handleRequestHint = async () => {
    if (!session || session.isExam || hintLoading) return;
    setHintLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/training/sessions/${session.id}/hint`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось получить подсказку.");
        return;
      }
      setHintData(data);
    } catch {
      setError("Сетевая ошибка при запросе подсказки.");
    } finally {
      setHintLoading(false);
    }
  };

  const submitAnswer = async (
    answerText: string,
    inputMode: "text" | "voice" | "quiz_choice",
    selectedOptionId?: string
  ) => {
    if (!session || session.status !== "active" || submitting) return;
    const clean = answerText.trim();
    if (!clean) return;

    setSubmitting(true);
    setError(null);
    setHintData(null);

    try {
      const res = await fetch(`/api/training/sessions/${session.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: clean, inputMode, selectedOptionId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка при проверке ответа.");
        return;
      }

      if (data.userMessage) {
        setMessages((prev) => [...prev, data.userMessage]);
      }
      if (data.evaluation) {
        setEvaluations((prev) => [...prev, data.evaluation]);
      }

      if (inputMode === "quiz_choice") {
        setQuizSubmitted(true);
        setPendingNextTurn(true);
        if (data.completed) {
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  status: data.session.status,
                  overallScore: data.session.overallScore,
                  summaryJson: data.summary,
                }
              : prev
          );
          await refreshSession();
        }
        return;
      }

      if (data.nextMessage) {
        setMessages((prev) => [...prev, data.nextMessage]);
      }

      if (data.completed || data.expired) {
        await refreshSession();
      } else if (data.session) {
        setSession((prev) => (prev ? { ...prev, currentTurn: data.session.currentTurn } : prev));
      }

      setDraft("");
      setDraftUsedVoice(false);
    } catch {
      setError("Сетевая ошибка при отправке ответа.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuizNext = async () => {
    setQuizSelected(null);
    setQuizSubmitted(false);
    setPendingNextTurn(false);
    await refreshSession();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-xs text-[var(--text-secondary)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
        <span>Загружаю тренировочную сессию...</span>
      </div>
    );
  }

  if (!session) {
    return (
      <Card className="p-8 text-center space-y-4">
        <AlertCircle className="mx-auto h-8 w-8 text-[var(--score-low)]" />
        <div className="text-sm font-semibold text-[var(--text-primary)]">
          {error || "Тренировочная сессия не найдена"}
        </div>
        <div className="flex justify-center gap-2">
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
      </Card>
    );
  }

  const finished = session.status !== "active";
  const methodologyCode =
    session.methodology && session.methodology in METHODOLOGY_MAP
      ? (session.methodology as MethodologyCode)
      : undefined;
  const activeMethodology = methodologyCode ? METHODOLOGY_MAP[methodologyCode] : null;
  const activePersona = CLIENT_PERSONAS.find((p) => p.id === (session.clientPersona as ClientPersona));
  const formatLabel =
    session.track === "sales"
      ? SALES_FORMATS.find((f) => f.id === (session.format as SalesFormat))?.label ?? session.format
      : INTERVIEW_FORMATS.find((f) => f.id === (session.format as InterviewFormat))?.label ?? session.format;

  const latestEval = evaluations.length > 0 ? mapEvaluation(evaluations[evaluations.length - 1]) : null;
  const quizQuestions = session.sessionPlanJson.quizQuestions ?? [];
  const currentQuizIndex = pendingNextTurn ? Math.max(0, session.currentTurn - 1) : session.currentTurn - 1;
  const currentQuizQuestion = quizQuestions[currentQuizIndex];

  const bugFixTasks = session.sessionPlanJson.bugFixTasks ?? [];
  const currentBugTask = bugFixTasks[session.currentTurn - 1] ?? bugFixTasks[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* Top Session Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={session.track === "sales" ? "/sales" : "/interviews"}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Настройки
            </Button>
          </Link>
          <span className="h-4 w-px bg-[var(--border-hairline)]" />
          <Badge tone="accent" mono>
            {session.track === "sales" ? session.methodology || "SALES" : formatLabel}
          </Badge>
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[260px] sm:max-w-md">
            {session.sessionPlanJson.title}
          </span>
          <Badge tone="outline" mono>
            Шаг {Math.min(session.currentTurn, session.totalTurns)}/{session.totalTurns}
          </Badge>
          <Badge tone="neutral" mono>
            {session.difficulty}
            {session.isAdaptive ? " · auto" : ""}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {session.isExam && session.remainingSeconds !== null && !finished && (
            <ExamTimer
              initialSeconds={session.remainingSeconds}
              paused={finished}
              onExpire={() => void handleFinish(true)}
            />
          )}
          {!finished ? (
            <Button variant="outline" size="sm" loading={finishing} onClick={() => void handleFinish(false)}>
              <Flag className="h-3.5 w-3.5" />
              Завершить с итогами
            </Button>
          ) : (
            <Badge tone={session.status === "expired" ? "mid" : "high"}>
              {session.status === "expired" ? "Время истекло" : "Завершена"}
            </Badge>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <div className="space-y-4 lg:col-span-7">
          {/* Context Card */}
          <Card subtle className="p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {session.track === "sales" && activePersona
                    ? `Клиент: ${activePersona.label} · ${formatLabel}`
                    : `${session.specialization || session.domain || "Собеседование"} · ${formatLabel}`}
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {session.sessionPlanJson.contextSummary}
                </p>
              </div>
            </div>

            {activeMethodology && !session.isExam && (
              <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                {activeMethodology.steps.map((step, idx) => {
                  const check = latestEval?.methodologyCheck?.[idx];
                  const done = check?.status === "done";
                  return (
                    <span
                      key={step.key}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]",
                        done
                          ? "border-[var(--score-high)] bg-[var(--score-high-soft)] text-[var(--score-high)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      )}
                    >
                      {done ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3 opacity-50" />}
                      <span className="font-mono font-semibold">{step.name}</span>
                    </span>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Completed Summary OR Active Format */}
          {finished && session.summaryJson ? (
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
                <div className="space-y-1.5 max-w-lg">
                  <Badge tone="high">Итоговый отчёт {session.isExam ? "экзамена" : "тренировки"}</Badge>
                  <h2 className="text-xl font-bold text-[var(--text-primary)]">
                    Итоговая оценка: {session.overallScore ?? session.summaryJson.overallScore}/100
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{session.summaryJson.verdict}</p>
                </div>
                <ScoreRing score={session.overallScore ?? session.summaryJson.overallScore} size={82} strokeWidth={6} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-high)]">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Сильные стороны
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                    {session.summaryJson.strengths.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-mid)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Зоны роста
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                    {session.summaryJson.weaknesses.map((w) => (
                      <li key={w}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-4 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
                  Персональные рекомендации
                </div>
                <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                  {session.summaryJson.recommendations.map((rec) => (
                    <li key={rec}>→ {rec}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href={session.track === "sales" ? "/sales" : "/interviews"}>
                  <Button variant="primary" size="md">
                    <RotateCcw className="h-4 w-4" />
                    Новая тренировка
                  </Button>
                </Link>
                <Link href={`/history/${session.id}`}>
                  <Button variant="secondary" size="md">
                    Открыть в истории
                  </Button>
                </Link>
                <Link href="/mistakes">
                  <Button variant="ghost" size="md">
                    Работа над ошибками
                  </Button>
                </Link>
              </div>
            </Card>
          ) : session.format === "quiz" && currentQuizQuestion ? (
            <QuizView
              question={currentQuizQuestion}
              selectedId={quizSelected}
              submitted={quizSubmitted}
              isExam={session.isExam}
              onSelect={setQuizSelected}
              onSubmit={() => {
                if (!quizSelected) return;
                const opt = currentQuizQuestion.options.find((o) => o.id === quizSelected);
                void submitAnswer(opt?.label || quizSelected, "quiz_choice", quizSelected);
              }}
              onNext={() => void handleQuizNext()}
            />
          ) : session.format === "bug_fix" && currentBugTask ? (
            <BugFixEditor
              task={currentBugTask}
              disabled={submitting}
              onSubmit={(combined, mode) => void submitAnswer(combined, mode)}
            />
          ) : (
            <>
              <Card>
                <CardHeader className="border-b border-[var(--border-hairline)] py-3.5">
                  <CardTitle className="text-sm">Ход тренировки</CardTitle>
                  <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                    Контекст сохраняется в БД
                  </span>
                </CardHeader>
                <CardContent className="p-4 space-y-3.5 max-h-[440px] overflow-y-auto">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex gap-3 rounded-xl border p-3.5",
                          isUser
                            ? "border-[var(--accent-border)] bg-[var(--accent-soft)]/50 ml-4 sm:ml-10"
                            : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 mr-2 sm:mr-6"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs",
                            isUser
                              ? "border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent)]"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          )}
                        >
                          {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                            <span>
                              {isUser
                                ? "Ваш ответ"
                                : session.track === "sales" && activePersona
                                  ? `AI-клиент (${activePersona.label})`
                                  : "AI-интервьюер"}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--text-tertiary)]">
                              Шаг {msg.turnNumber}
                            </span>
                            {msg.inputMode === "voice" && (
                              <Badge tone="neutral">
                                <Mic className="h-2.5 w-2.5" />
                                Голос
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {submitting && (
                    <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 px-4 py-3 text-xs text-[var(--text-secondary)]">
                      <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                      <span>AI анализирует ответ, выставляет баллы 0–100 и готовит следующий ход...</span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {hintData && !session.isExam && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--text-primary)] space-y-1">
                  <div className="font-semibold text-[var(--accent)]">Подсказка AI-тренера</div>
                  <p className="leading-relaxed">{hintData.hint}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Чек-лист: {hintData.checklistTip}</p>
                </div>
              )}

              <Card className="p-4 space-y-3">
                <Textarea
                  value={draft}
                  disabled={submitting}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      e.preventDefault();
                      void submitAnswer(draft, draftUsedVoice ? "voice" : "text");
                    }
                  }}
                  placeholder={
                    session.track === "sales"
                      ? `Сформулируйте ответ по методике ${session.methodology || "PAS"}... (Ctrl+Enter для отправки)`
                      : "Введите развёрнутый ответ или надиктуйте голосом... (Ctrl+Enter для отправки)"
                  }
                  className="min-h-[112px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <VoiceButton
                      disabled={submitting}
                      onTranscript={(text) => {
                        setDraftUsedVoice(true);
                        setDraft((prev) => (prev ? `${prev} ${text}` : text));
                      }}
                    />
                    {!session.isExam && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={hintLoading}
                        disabled={submitting}
                        onClick={() => void handleRequestHint()}
                      >
                        <Lightbulb className="h-3.5 w-3.5" />
                        Подсказка
                      </Button>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    size="md"
                    loading={submitting}
                    disabled={!draft.trim()}
                    onClick={() => void submitAnswer(draft, draftUsedVoice ? "voice" : "text")}
                  >
                    {submitting ? "Оцениваю..." : "Отправить ответ"}
                    {!submitting && <Send className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Right Analytical Evaluation Zone */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <EvaluationPanel
            evaluation={latestEval}
            isExamLocked={session.isExam && !finished}
            methodologyCode={methodologyCode}
          />
        </div>
      </div>
    </motion.div>
  );
}
