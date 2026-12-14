"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  Play,
  Sparkles,
  RefreshCw,
  Calendar,
  Target,
  AlertCircle,
  Database,
  Map,
} from "lucide-react";
import type { LearningPlanItemJson } from "@/db/schema";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, FieldLabel } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn } from "@/lib/utils/cn";

interface LearningPlanRecord {
  id: string;
  title: string;
  goal: string;
  horizonDays: number;
  focusTrack: "sales" | "interview" | "mixed";
  itemsJson: LearningPlanItemJson[];
  createdAt: string;
}

export function LearningPlanView() {
  const router = useRouter();
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [plan, setPlan] = useState<LearningPlanRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [launchingStepId, setLaunchingStepId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [horizon, setHorizon] = useState<7 | 14 | 30>(7);
  const [focus, setFocus] = useState<"mixed" | "sales" | "interview">("mixed");
  const [goal, setGoal] = useState("Подготовиться к офферу Senior и поднять методику продаж выше 85/100");

  useEffect(() => {
    let active = true;
    fetch("/api/learning-plan")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDbConfigured(Boolean(data.dbConfigured));
        if (data.plan) {
          setPlan(data.plan);
          setGoal(data.plan.goal);
          setHorizon(data.plan.horizonDays === 30 ? 30 : data.plan.horizonDays === 14 ? 14 : 7);
          setFocus(data.plan.focusTrack || "mixed");
        }
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить персональный план.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/learning-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, horizonDays: horizon, focusTrack: focus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось сформировать AI-план.");
        return;
      }
      setPlan(data.plan);
    } catch {
      setError("Сетевая ошибка при генерации плана.");
    } finally {
      setGenerating(false);
    }
  };

  const toggleCompleted = async (step: LearningPlanItemJson) => {
    if (!plan) return;
    const nextCompleted = !step.completed;
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            itemsJson: prev.itemsJson.map((i) => (i.id === step.id ? { ...i, completed: nextCompleted } : i)),
          }
        : prev
    );

    await fetch("/api/learning-plan", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: plan.id, stepId: step.id, completed: nextCompleted }),
    });
  };

  const handleLaunchStep = async (step: LearningPlanItemJson) => {
    setError(null);
    setLaunchingStepId(step.id);
    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: step.track,
          format: step.format,
          methodology: step.track === "sales" ? step.methodology || "PAS" : undefined,
          clientPersona: step.track === "sales" ? step.persona || "skeptical" : undefined,
          specialization: step.track === "interview" ? step.specialization || step.title : undefined,
          difficulty: step.difficulty || "adaptive",
          customContext: `Шаг из персонального плана обучения: ${step.title}.\nПричина рекомендации: ${step.reason}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить шаг плана.");
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при запуске шага.");
    } finally {
      setLaunchingStepId(null);
    }
  };

  const steps = plan?.itemsJson ?? [];
  const completedCount = steps.filter((s) => s.completed).length;
  const progressPct = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Персональный маршрут"
        title="AI-план обучения"
        description="AI анализирует вашу историю тренировок, слабые темы (< 70) и цель, формируя конкретный план тренировок на 7, 14 или 30 дней."
      />

      {dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <span>Для генерации и сохранения AI-плана подключите `DATABASE_URL` и AI-ключ в `.env.local`.</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              Генератор персонального плана
            </CardTitle>
            <CardDescription>Укажите цель, фокус и горизонт — AI соберёт дорожную карту по вашим реальным данным</CardDescription>
          </div>
          <Badge tone="accent" mono>
            {horizon} дней
          </Badge>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerate} className="grid grid-cols-1 gap-4 md:grid-cols-12 items-end">
            <div className="md:col-span-5">
              <FieldLabel htmlFor="plan-goal">Ваша главная цель</FieldLabel>
              <Input id="plan-goal" value={goal} onChange={(e) => setGoal(e.target.value)} required minLength={5} />
            </div>
            <div className="md:col-span-3">
              <FieldLabel htmlFor="plan-focus">Фокус плана</FieldLabel>
              <Select
                id="plan-focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value as "mixed" | "sales" | "interview")}
              >
                <option value="mixed">Оба направления</option>
                <option value="sales">Только продажи и маркетинг</option>
                <option value="interview">Только собеседования</option>
              </Select>
            </div>
            <div className="md:col-span-2">
              <FieldLabel htmlFor="plan-horizon">Горизонт</FieldLabel>
              <Select
                id="plan-horizon"
                value={String(horizon)}
                onChange={(e) => setHorizon(Number(e.target.value) as 7 | 14 | 30)}
              >
                <option value="7">7 дней</option>
                <option value="14">14 дней</option>
                <option value="30">30 дней</option>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={generating}
                disabled={dbConfigured === false}
                className="w-full"
              >
                {!generating && <RefreshCw className="h-3.5 w-3.5" />}
                {generating ? "Собираю..." : plan ? "Пересобрать" : "Сформировать"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="h-48 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
      ) : !plan ? (
        <EmptyState
          icon={Map}
          title="Персональный план ещё не сформирован"
          description="Нажмите «Сформировать» выше — AI учтёт ваши слабые темы, адаптивный уровень и целевую роль, создав конкретный график тренировок."
        />
      ) : (
        <>
          <Card subtle className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent)]">
                  <Target className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{plan.title}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Выполнено {completedCount} из {steps.length} шагов · Горизонт {plan.horizonDays} дн.
                  </div>
                </div>
              </div>
              <span className="font-mono text-sm font-bold text-[var(--accent)]">{progressPct}%</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </Card>

          <div className="space-y-3">
            {steps.map((step) => (
              <Card key={step.id} className={cn("transition-opacity", step.completed && "opacity-75")}>
                <div className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void toggleCompleted(step)}
                      className="mt-0.5 shrink-0 text-[var(--text-tertiary)] hover:text-[var(--accent)] cursor-pointer"
                      aria-label={step.completed ? "Снять отметку выполнения" : "Отметить шаг выполненным"}
                    >
                      {step.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-[var(--score-high)]" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="outline" mono>
                          <Calendar className="h-3 w-3" />
                          День {step.day}
                        </Badge>
                        <Badge tone={step.track === "sales" ? "accent" : "neutral"}>
                          {step.methodology || step.format}
                        </Badge>
                        <Badge tone="neutral" mono>
                          {step.difficulty}
                        </Badge>
                        <span className="text-[11px] text-[var(--text-tertiary)]">~{step.durationMin} мин</span>
                      </div>
                      <h3
                        className={cn(
                          "text-sm font-semibold text-[var(--text-primary)]",
                          step.completed && "line-through text-[var(--text-secondary)]"
                        )}
                      >
                        {step.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        <span className="font-medium text-[var(--text-primary)]">Почему этот шаг: </span>
                        {step.reason}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                    <Button
                      variant={step.completed ? "secondary" : "primary"}
                      size="sm"
                      loading={launchingStepId === step.id}
                      onClick={() => void handleLaunchStep(step)}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {step.completed ? "Пройти ещё раз" : "Запустить шаг"}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
}
