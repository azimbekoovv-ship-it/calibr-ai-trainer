"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  FileSearch,
  CheckCircle2,
  SlidersHorizontal,
  Sparkles,
  Check,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import {
  INTERVIEW_DOMAINS,
  INTERVIEW_FORMATS,
  INTERVIEW_GRADES,
  type InterviewFormat,
} from "@/data/interview-domains";
import type { VacancyContextJson } from "@/db/schema";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Input, Textarea, Select, FieldLabel } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

const SAMPLE_VACANCIES = [
  {
    label: "Senior Frontend Engineer",
    text: `Компания: FinPay (высоконагруженный финтех-маркетплейс)
Позиция: Senior Frontend Engineer (React / Next.js / TypeScript)

Обязанности:
- Проектирование архитектуры клиентских модулей на Next.js App Router и React 19
- Оптимизация Core Web Vitals (LCP, INP) и снижение bundle size
- Проведение code review, поиск и устранение узких мест производительности
- Интеграция с REST/SSE API и проектирование устойчивых клиентских состояний

Требования:
- Опыт коммерческой разработки на TypeScript и React от 4 лет
- Глубокое понимание кэширования Next.js, SSR/RSC и браузерного event loop
- Опыт профилирования памяти, Web Security (XSS/CSRF) и тестирования`,
  },
  {
    label: "Product Manager B2B SaaS",
    text: `Компания: MetricFlow (B2B SaaS аналитика)
Позиция: Middle/Senior Product Manager

Обязанности:
- Рост активации новых команд и снижение churn в первые 60 дней
- Проведение customer discovery, формулировка продуктовых гипотез и запуск A/B-тестов
- Управление юнит-экономикой (CAC, LTV, Payback Period) и приоритизация бэклога

Требования:
- Опыт в B2B SaaS от 3 лет, уверенная работа с SQL и когортным анализом
- Умение защищать продуктовые решения цифрами перед стейкхолдерами`,
  },
];

export function InterviewSetupView() {
  const router = useRouter();
  const [setupMode, setSetupMode] = useState<"domain" | "vacancy">("domain");

  const [domainId, setDomainId] = useState(INTERVIEW_DOMAINS[0].id);
  const [specialization, setSpecialization] = useState(INTERVIEW_DOMAINS[0].specializations[0]);
  const [customSpecialization, setCustomSpecialization] = useState("");
  const [grade, setGrade] = useState<"adaptive" | "junior" | "middle" | "senior" | "expert">("adaptive");
  const [format, setFormat] = useState<InterviewFormat>("interview_sim");

  const [vacancyText, setVacancyText] = useState("");
  const [vacancyAnalysis, setVacancyAnalysis] = useState<VacancyContextJson | null>(null);
  const [analyzingVacancy, setAnalyzingVacancy] = useState(false);

  const [isExam, setIsExam] = useState(false);
  const [examMinutes, setExamMinutes] = useState(15);

  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeDomain = INTERVIEW_DOMAINS.find((d) => d.id === domainId) ?? INTERVIEW_DOMAINS[0];
  const activeFormat = INTERVIEW_FORMATS.find((f) => f.id === format) ?? INTERVIEW_FORMATS[0];

  const handleDomainChange = (nextDomainId: string) => {
    setDomainId(nextDomainId);
    const next = INTERVIEW_DOMAINS.find((d) => d.id === nextDomainId);
    if (next) {
      setSpecialization(next.specializations[0]);
    }
  };

  const handleAnalyzeVacancy = async () => {
    if (vacancyText.trim().length < 20) return;
    setError(null);
    setAnalyzingVacancy(true);
    try {
      const res = await fetch("/api/interviews/analyze-vacancy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vacancyText: vacancyText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось разобрать вакансию.");
        return;
      }
      setVacancyAnalysis(data.analysis);
    } catch {
      setError("Сетевая ошибка при анализе вакансии.");
    } finally {
      setAnalyzingVacancy(false);
    }
  };

  const resolvedSpecialization =
    setupMode === "vacancy" && vacancyAnalysis
      ? vacancyAnalysis.position
      : specialization === "__custom__"
        ? customSpecialization.trim() || "Специалист"
        : specialization;

  const handleStart = async () => {
    setError(null);
    setStarting(true);
    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: "interview",
          format,
          domain: setupMode === "vacancy" ? "По вакансии" : activeDomain.label,
          specialization: resolvedSpecialization,
          difficulty: grade,
          isExam,
          examMinutes,
          vacancyContext: setupMode === "vacancy" ? vacancyAnalysis : null,
          vacancyText: setupMode === "vacancy" && !vacancyAnalysis ? vacancyText.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить собеседование.");
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при создании сессии.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Направление 2 · Собеседования"
        title="Подготовка к собеседованиям"
        description="Отработайте все 5 форматов оценки — от тестов и кейсов до поиска ошибок и многоходовой симуляции с уточняющими вопросами — или загрузите реальную вакансию."
        actions={
          <Tabs
            value={setupMode}
            onChange={(next) => {
              setSetupMode(next);
              setError(null);
            }}
            options={[
              { value: "domain", label: "По специализации" },
              { value: "vacancy", label: "По конкретной вакансии" },
            ]}
          />
        }
      />

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-4 text-xs text-[var(--score-low)]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-8">
          {setupMode === "domain" ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>1. Профессиональное направление и специализация</CardTitle>
                  <CardDescription>Выберите область и конкретную роль для генерации профильных вопросов</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {INTERVIEW_DOMAINS.map((item) => {
                    const selected = item.id === domainId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleDomainChange(item.id)}
                        className={cn(
                          "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</span>
                          {selected && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white dark:text-[#0d0f12]">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                          {item.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="interview-spec">Специализация</FieldLabel>
                    <Select
                      id="interview-spec"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                    >
                      {activeDomain.specializations.map((spec) => (
                        <option key={spec} value={spec}>
                          {spec}
                        </option>
                      ))}
                      <option value="__custom__">Указать свою роль...</option>
                    </Select>
                    {specialization === "__custom__" && (
                      <Input
                        className="mt-2"
                        placeholder="Например: Staff Security Engineer"
                        value={customSpecialization}
                        onChange={(e) => setCustomSpecialization(e.target.value)}
                      />
                    )}
                  </div>

                  <div>
                    <FieldLabel htmlFor="interview-grade">Уровень сложности (грейд)</FieldLabel>
                    <Select
                      id="interview-grade"
                      value={grade}
                      onChange={(e) =>
                        setGrade(e.target.value as "adaptive" | "junior" | "middle" | "senior" | "expert")
                      }
                    >
                      {INTERVIEW_GRADES.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label} — {g.hint}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-[var(--text-tertiary)] mr-1">Ключевые темы:</span>
                  {activeDomain.coreTopics.map((topic) => (
                    <Badge key={topic} tone="neutral">
                      {topic}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Подготовка по конкретной вакансии</CardTitle>
                  <CardDescription>
                    Вставьте текст описания вакансии — AI выделит требования, стек и соберёт индивидуальное интервью
                  </CardDescription>
                </div>
                <Badge tone="accent">AI-анализ вакансии</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[var(--text-tertiary)]">Вставить пример:</span>
                  {SAMPLE_VACANCIES.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => {
                        setVacancyText(sample.text);
                        setVacancyAnalysis(null);
                      }}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <div>
                  <FieldLabel htmlFor="vacancy-description" hint={`${vacancyText.length} симв.`}>
                    Описание вакансии
                  </FieldLabel>
                  <Textarea
                    id="vacancy-description"
                    className="min-h-[168px] font-sans text-xs"
                    placeholder="Вставьте обязанности, требования, стек и ожидания из вакансии..."
                    value={vacancyText}
                    onChange={(e) => {
                      setVacancyText(e.target.value);
                      setVacancyAnalysis(null);
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[var(--text-tertiary)]">
                    Можно предварительно разобрать требования или сразу запустить собеседование.
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={analyzingVacancy}
                    disabled={vacancyText.trim().length < 20}
                    onClick={handleAnalyzeVacancy}
                  >
                    <FileSearch className="h-3.5 w-3.5" />
                    {analyzingVacancy ? "Анализирую..." : "Разобрать требования"}
                  </Button>
                </div>

                {vacancyAnalysis && (
                  <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {vacancyAnalysis.position}
                        </span>
                      </div>
                      <Badge tone="accent" mono>
                        Грейд: {vacancyAnalysis.grade}
                      </Badge>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                        Извлечённые требования (Must-Have):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {vacancyAnalysis.mustHave.map((skill) => (
                          <Badge key={skill} tone="neutral">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">
                        Индивидуальная программа интервью:
                      </div>
                      <ul className="space-y-1.5">
                        {vacancyAnalysis.questionPlan.map((q, idx) => (
                          <li key={q} className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent)] mt-0.5" />
                            <span>
                              <span className="font-mono text-[var(--text-tertiary)] mr-1">0{idx + 1}.</span>
                              {q}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>{setupMode === "domain" ? "2. Формат тренировки" : "Формат интервью по вакансии"}</CardTitle>
                <CardDescription>Предусмотрены все 5 форматов проверки профессиональных навыков</CardDescription>
              </div>
              <Badge tone="neutral" mono>
                5 форматов
              </Badge>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {INTERVIEW_FORMATS.map((item, idx) => {
                  const selected = item.id === format;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormat(item.id)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer",
                        idx === INTERVIEW_FORMATS.length - 1 && "sm:col-span-2",
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={selected ? "accent" : "neutral"}>{item.badge}</Badge>
                          <Badge tone="outline" mono>
                            {item.turns} шагов
                          </Badge>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{item.description}</p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Сводка собеседования</CardTitle>
                <CardDescription>Индивидуальные параметры сессии</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Режим</dt>
                  <dd className="font-medium text-[var(--text-primary)]">
                    {setupMode === "vacancy" ? "По вакансии" : activeDomain.label}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Роль</dt>
                  <dd className="font-medium text-right text-[var(--text-primary)] truncate max-w-[180px]">
                    {resolvedSpecialization}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Формат</dt>
                  <dd className="font-medium text-right text-[var(--text-primary)]">{activeFormat.label}</dd>
                </div>
                <div className="flex justify-between gap-2 py-1">
                  <dt className="text-[var(--text-tertiary)]">Грейд</dt>
                  <dd className="font-mono font-medium text-[var(--text-primary)]">
                    {setupMode === "vacancy" && vacancyAnalysis
                      ? vacancyAnalysis.grade
                      : INTERVIEW_GRADES.find((g) => g.id === grade)?.label}
                  </dd>
                </div>
              </dl>

              <div
                className={cn(
                  "rounded-xl border p-3.5 transition-colors",
                  isExam
                    ? "border-[var(--score-mid)] bg-[var(--score-mid-soft)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60"
                )}
              >
                <label className="flex items-start justify-between gap-3 cursor-pointer">
                  <div className="flex items-start gap-2.5">
                    <Clock
                      className={cn(
                        "h-4 w-4 mt-0.5 shrink-0",
                        isExam ? "text-[var(--score-mid)]" : "text-[var(--text-secondary)]"
                      )}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">Режим экзамена</div>
                      <div className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                        Серверный таймер, скрытые подсказки и итоговый вердикт найма только после завершения.
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isExam}
                    onChange={(e) => setIsExam(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent)] cursor-pointer"
                  />
                </label>

                {isExam && (
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Таймер</span>
                    <div className="flex gap-1">
                      {[10, 15, 25].map((min) => (
                        <button
                          key={min}
                          type="button"
                          onClick={() => setExamMinutes(min)}
                          className={cn(
                            "rounded-md px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer border",
                            examMinutes === min
                              ? "border-[var(--score-mid)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                              : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60"
                          )}
                        >
                          {min} мин
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="lg"
                loading={starting}
                className="w-full"
                disabled={setupMode === "vacancy" && vacancyText.trim().length < 20}
                onClick={handleStart}
              >
                {starting
                  ? "AI готовит собеседование..."
                  : isExam
                    ? "Начать экзамен-интервью"
                    : "Начать собеседование"}
                {!starting && <ArrowRight className="h-4 w-4" />}
              </Button>

              <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span>Ответы можно вводить текстом или надиктовывать голосом.</span>
              </div>
            </CardContent>
          </Card>

          <Card subtle className="p-4">
            <div className="flex items-start gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                В формате симуляции AI сохраняет контекст всей беседы и задаёт точные уточняющие вопросы по деталям,
                метрикам и компромиссам.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
