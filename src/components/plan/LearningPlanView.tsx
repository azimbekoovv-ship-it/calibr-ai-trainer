"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, Play, Sparkles, RefreshCw, Calendar, Target } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, FieldLabel } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface PlanStep {
  id: string;
  day: number;
  title: string;
  track: "sales" | "interview";
  tag: string;
  difficulty: string;
  durationMin: number;
  reason: string;
  completed: boolean;
  launchHref: string;
}

const INITIAL_PLAN_STEPS: PlanStep[] = [
  {
    id: "p1",
    day: 1,
    title: "Закрыть пробел в PASTOR: усиление боли и трансформация",
    track: "sales",
    tag: "PASTOR · Возражения",
    difficulty: "Middle",
    durationMin: 15,
    reason: "Средний балл по PASTOR — 61/100 (ниже целевого порога 80).",
    completed: true,
    launchHref: "/session/plan-p1?track=sales&methodology=PASTOR&format=objections&persona=hesitant",
  },
  {
    id: "p2",
    day: 2,
    title: "Поиск и исправление ошибок в асинхронном коде (React / API)",
    track: "interview",
    tag: "Поиск ошибок",
    difficulty: "Senior",
    durationMin: 20,
    reason: "Прошлая сессия формата Bug Fix завершилась на 66/100 (пропущен AbortController).",
    completed: true,
    launchHref: "/session/plan-p2?track=interview&format=bug_fix&specialization=Senior+Frontend+Engineer",
  },
  {
    id: "p3",
    day: 3,
    title: "Жёсткие переговоры по цене с агрессивным ЛПР (4P)",
    track: "sales",
    tag: "4P · Симуляция",
    difficulty: "Senior",
    durationMin: 15,
    reason: "Укрепить аргументацию через доказательства и SLA вместо скидок.",
    completed: false,
    launchHref: "/session/plan-p3?track=sales&methodology=4P&format=client_sim&persona=aggressive",
  },
  {
    id: "p4",
    day: 5,
    title: "Практический кейс: диагностика деградации Core Web Vitals",
    track: "interview",
    tag: "Кейс",
    difficulty: "Senior",
    durationMin: 20,
    reason: "Ключевое требование из вашей последней разобранной вакансии FinPay.",
    completed: false,
    launchHref: "/session/plan-p4?track=interview&format=case_study&specialization=Senior+Frontend+Engineer",
  },
  {
    id: "p5",
    day: 7,
    title: "Контрольный экзамен с таймером (без подсказок)",
    track: "sales",
    tag: "Экзамен · ACCA",
    difficulty: "Senior",
    durationMin: 12,
    reason: "Проверка закрепления материала под давлением времени для перехода на уровень Senior.",
    completed: false,
    launchHref: "/session/plan-p5?track=sales&methodology=ACCA&format=presentation&persona=skeptical&exam=1&examMin=12",
  },
];

export function LearningPlanView() {
  const router = useRouter();
  const [horizon, setHorizon] = useState<"7" | "14" | "30">("7");
  const [focus, setFocus] = useState<"mixed" | "sales" | "interview">("mixed");
  const [goal, setGoal] = useState("Подготовиться к офферу Senior и поднять методику продаж выше 85/100");
  const [steps, setSteps] = useState<PlanStep[]>(INITIAL_PLAN_STEPS);

  const visibleSteps = steps.filter((s) => (focus === "mixed" ? true : s.track === focus));
  const completedCount = visibleSteps.filter((s) => s.completed).length;
  const progressPct = visibleSteps.length > 0 ? Math.round((completedCount / visibleSteps.length) * 100) : 0;

  const toggleCompleted = (id: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)));
  };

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
        description="Сформирован на основе вашей истории тренировок, слабых тем (балл < 70) и пробелов резюме. Каждый шаг запускается в один клик."
      />

      {/* Plan Generator Controls */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              Настройки персонального плана
            </CardTitle>
            <CardDescription>Укажите цель, фокус и горизонт — AI пересоберёт последовательность шагов</CardDescription>
          </div>
          <Badge tone="accent" mono>
            {horizon} дней
          </Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-12 items-end">
          <div className="md:col-span-5">
            <FieldLabel htmlFor="plan-goal">Ваша главная цель</FieldLabel>
            <Input id="plan-goal" value={goal} onChange={(e) => setGoal(e.target.value)} />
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
              value={horizon}
              onChange={(e) => setHorizon(e.target.value as "7" | "14" | "30")}
            >
              <option value="7">7 дней</option>
              <option value="14">14 дней</option>
              <option value="30">30 дней</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={() => setSteps((prev) => prev.map((s) => ({ ...s, completed: false })))}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Обновить
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Progress Strip */}
      <Card subtle className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent)]">
              <Target className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Прогресс плана: {completedCount} из {visibleSteps.length} шагов ({progressPct}%)
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Рекомендуемый ритм: 15–20 минут в день · Автообновление после каждой завершённой сессии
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

      {/* Roadmap Timeline */}
      <div className="space-y-3">
        {visibleSteps.map((step) => (
          <Card
            key={step.id}
            className={cn("transition-opacity", step.completed && "opacity-75")}
          >
            <div className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleCompleted(step.id)}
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
                    <Badge tone={step.track === "sales" ? "accent" : "neutral"}>{step.tag}</Badge>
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
                  onClick={() => router.push(step.launchHref)}
                >
                  <Play className="h-3.5 w-3.5" />
                  {step.completed ? "Пройти ещё раз" : "Запустить шаг"}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}
