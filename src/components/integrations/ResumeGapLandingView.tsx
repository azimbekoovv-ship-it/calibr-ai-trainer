"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Send, Target, CheckCircle2, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { cn } from "@/lib/utils/cn";

export interface ResumeGapPayload {
  code: string;
  position: string;
  matchPercent: number;
  missingSkills: string[];
  vacancyDescription: string;
  candidateName?: string;
}

const DEFAULT_PREVIEW_GAP: ResumeGapPayload = {
  code: "demo8k4p",
  position: "Senior Frontend Engineer (Next.js / React)",
  matchPercent: 64,
  missingSkills: [
    "Next.js App Router caching & revalidation",
    "Core Web Vitals (LCP / INP) оптимизация",
    "Web Security (CSP, XSS, CSRF)",
    "System Design высоконагруженного фронтенда",
  ],
  vacancyDescription:
    "Ищем Senior Frontend Engineer для развития высоконагруженного маркетплейса. Задачи: проектирование архитектуры на Next.js App Router и React 19, оптимизация Core Web Vitals, кэширование на уровне сервера и CDN, защита клиентских потоков (CSP/XSS/CSRF) и проведение code review.",
  candidateName: "Кандидат",
};

export function ResumeGapLandingView({
  code,
  initialData,
}: {
  code: string;
  initialData?: ResumeGapPayload;
}) {
  const router = useRouter();
  const data = initialData ?? { ...DEFAULT_PREVIEW_GAP, code };

  const [selectedSkill, setSelectedSkill] = useState<string>("__all__");
  const [format, setFormat] = useState<InterviewFormat>("interview_sim");
  const [showVacancy, setShowVacancy] = useState(false);

  const handleStart = () => {
    const focusLabel =
      selectedSkill === "__all__"
        ? `${data.position} · Все пробелы (${data.missingSkills.length})`
        : `${data.position} · ${selectedSkill}`;

    const params = new URLSearchParams({
      track: "interview",
      format,
      specialization: focusLabel,
      difficulty: "senior",
      gapCode: code,
    });
    router.push(`/session/gap-${code}?${params.toString()}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow={`Персональная ссылка из конструктора резюме · /gap/${code}`}
        title={`Тренировка по пробелам: ${data.position}`}
        description="AI уже учёл описание вакансии и список недостающих навыков из вашего резюме. Выберите конкретный пробел или пройдите комплексную тренировку."
        actions={
          <Link href="/integrations">
            <Button variant="secondary" size="sm">
              <Send className="h-3.5 w-3.5" />
              Продолжить в Telegram
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-5 lg:col-span-8">
          {/* Match Card */}
          <Card>
            <CardContent className="p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <ScoreRing score={data.matchPercent} size={78} strokeWidth={6} />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="mid">Совпадение резюме</Badge>
                    <Badge tone="neutral" mono>
                      Пробелов: {data.missingSkills.length}
                    </Badge>
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">{data.position}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Закрытие {data.missingSkills.length} недостающих навыков на интервью поднимет готовность выше 85%.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Missing Skills Map */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-[var(--accent)]" />
                  1. Выберите фокус тренировки
                </CardTitle>
                <CardDescription>Отработайте все пробелы сразу или сфокусируйтесь на одном конкретном навыке</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedSkill("__all__")}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                  selectedSkill === "__all__"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                )}
              >
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Комплексная тренировка по всем пробелам ({data.missingSkills.length})
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    AI пройдёт по каждому недостаточному навыку в контексте целевой вакансии
                  </div>
                </div>
                {selectedSkill === "__all__" && <CheckCircle2 className="h-4 w-4 text-[var(--accent)] shrink-0" />}
              </button>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {data.missingSkills.map((skill) => {
                  const active = selectedSkill === skill;
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => setSelectedSkill(skill)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 hover:border-[var(--border-strong)]"
                      )}
                    >
                      <span className="text-xs font-medium text-[var(--text-primary)]">{skill}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-[var(--accent)] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Format selector */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>2. Формат отработки пробелов</CardTitle>
                <CardDescription>Поддерживаются все 5 форматов подготовки к собеседованию</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {INTERVIEW_FORMATS.map((f) => {
                const active = format === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{f.label}</div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)] leading-snug">{f.description}</p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {/* Collapsible Vacancy Context */}
          <Card>
            <button
              type="button"
              onClick={() => setShowVacancy((prev) => !prev)}
              className="flex w-full items-center justify-between px-5 py-4 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <FileText className="h-4 w-4 text-[var(--text-secondary)]" />
                Описание целевой вакансии
              </div>
              {showVacancy ? (
                <ChevronUp className="h-4 w-4 text-[var(--text-tertiary)]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[var(--text-tertiary)]" />
              )}
            </button>
            {showVacancy && (
              <CardContent className="border-t border-[var(--border-hairline)] pt-4">
                <p className="text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-line">
                  {data.vacancyDescription}
                </p>
              </CardContent>
            )}
          </Card>
        </div>

        {/* Sticky Launch Card */}
        <div className="lg:col-span-4 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Готово к запуску</CardTitle>
                <CardDescription>Без обязательной регистрации — прогресс сохраняется автоматически</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <span className="text-[var(--text-tertiary)]">Код пакета</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{code}</span>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <span className="text-[var(--text-tertiary)]">Фокус</span>
                  <span className="font-medium text-right text-[var(--text-primary)] max-w-[180px] truncate">
                    {selectedSkill === "__all__" ? "Все недостающие навыки" : selectedSkill}
                  </span>
                </div>
                <div className="flex justify-between gap-2 py-1">
                  <span className="text-[var(--text-tertiary)]">Формат</span>
                  <span className="font-medium text-right text-[var(--text-primary)]">
                    {INTERVIEW_FORMATS.find((f) => f.id === format)?.label}
                  </span>
                </div>
              </div>

              <Button variant="primary" size="lg" className="w-full" onClick={handleStart}>
                Начать тренировку по пробелам
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
