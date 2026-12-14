"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Send,
  Target,
  CheckCircle2,
  FileText,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
} from "lucide-react";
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
  candidateName?: string | null;
  telegramUrl?: string;
}

export function ResumeGapLandingView({ code }: { code: string }) {
  const router = useRouter();
  const [data, setData] = useState<ResumeGapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSkill, setSelectedSkill] = useState<string>("__all__");
  const [format, setFormat] = useState<InterviewFormat>("interview_sim");
  const [showVacancy, setShowVacancy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/integrations/resume-gap/${encodeURIComponent(code)}`)
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (!active) return;
        if (!ok) {
          setLoadError(body.error || "Персональная ссылка не найдена или истекла.");
          return;
        }
        setData(body);
      })
      .catch(() => {
        if (active) setLoadError("Не удалось загрузить данные по персональной ссылке.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  const handleStart = async () => {
    if (!data) return;
    setStartError(null);
    setStarting(true);
    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: "interview",
          format,
          specialization: data.position,
          difficulty: "adaptive",
          resumeGapCode: data.code,
          selectedGapSkill: selectedSkill,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setStartError(body.error || "Не удалось запустить тренировку по пробелам.");
        return;
      }
      router.push(`/session/${body.session.id}`);
    } catch {
      setStartError("Сетевая ошибка при запуске тренировки.");
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-xs text-[var(--text-secondary)]">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
        <span>Загружаю персональную карту пробелов...</span>
      </div>
    );
  }

  if (!data) {
    return (
      <Card className="p-8 text-center space-y-4">
        <AlertCircle className="mx-auto h-8 w-8 text-[var(--score-low)]" />
        <div className="text-sm font-semibold text-[var(--text-primary)]">{loadError || "Ссылка не найдена"}</div>
        <div className="flex justify-center gap-2">
          <Link href="/integrations">
            <Button variant="primary" size="sm">
              Создать ссылку в песочнице API
            </Button>
          </Link>
          <Link href="/interviews">
            <Button variant="secondary" size="sm">
              Перейти к собеседованиям
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow={`Персональная ссылка из конструктора резюме · /gap/${data.code}`}
        title={`Тренировка по пробелам: ${data.position}`}
        description="AI уже учёл описание вакансии и список недостающих навыков из вашего резюме. Выберите конкретный пробел или пройдите комплексную тренировку."
        actions={
          data.telegramUrl ? (
            <a href={data.telegramUrl} target="_blank" rel="noreferrer">
              <Button variant="secondary" size="sm">
                <Send className="h-3.5 w-3.5" />
                Продолжить в Telegram
              </Button>
            </a>
          ) : undefined
        }
      />

      {startError && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{startError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-5 lg:col-span-8">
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
                  <span className="font-mono font-semibold text-[var(--text-primary)]">{data.code}</span>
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

              <Button
                variant="primary"
                size="lg"
                loading={starting}
                className="w-full"
                onClick={() => void handleStart()}
              >
                {starting ? "AI готовит тренировку..." : "Начать тренировку по пробелам"}
                {!starting && <ArrowRight className="h-4 w-4" />}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
