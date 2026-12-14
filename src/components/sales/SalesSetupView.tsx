"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Clock,
  SlidersHorizontal,
  ShieldAlert,
  Sparkles,
  Check,
  FilePlus2,
  AlertCircle,
} from "lucide-react";
import {
  METHODOLOGIES,
  METHODOLOGY_MAP,
  BUSINESS_INDUSTRIES,
  SALES_FORMATS,
  CLIENT_PERSONAS,
  DIFFICULTY_LEVELS,
  type MethodologyCode,
  type SalesFormat,
  type ClientPersona,
  type DifficultyLevel,
} from "@/data/methodologies";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Textarea, Select, FieldLabel } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface SavedScenarioOption {
  id: string;
  track: string;
  title: string;
  configJson: {
    methodology?: string;
    clientPersona?: string;
    salesFormat?: string;
  };
}

export function SalesSetupView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCode = searchParams.get("methodology") as MethodologyCode | null;
  const validInitialCode: MethodologyCode =
    initialCode && initialCode in METHODOLOGY_MAP ? initialCode : "PAS";
  const initialExam = searchParams.get("exam") === "1";

  const [methodology, setMethodology] = useState<MethodologyCode>(validInitialCode);
  const [format, setFormat] = useState<SalesFormat>("client_sim");
  const [persona, setPersona] = useState<ClientPersona>("skeptical");
  const [industry, setIndustry] = useState<string>(BUSINESS_INDUSTRIES[0]);
  const [customIndustry, setCustomIndustry] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("adaptive");
  const [isExam, setIsExam] = useState(initialExam);
  const [examMinutes, setExamMinutes] = useState(12);

  const [savedScenarios, setSavedScenarios] = useState<SavedScenarioOption[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("");
  const [useCustomScenario, setUseCustomScenario] = useState(false);
  const [productName, setProductName] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [productValue, setProductValue] = useState("");

  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/scenarios")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.scenarios)) return;
        setSavedScenarios(data.scenarios.filter((s: SavedScenarioOption) => s.track === "sales"));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeMethodology = METHODOLOGY_MAP[methodology];
  const activeFormat = SALES_FORMATS.find((f) => f.id === format) ?? SALES_FORMATS[0];
  const activePersona = CLIENT_PERSONAS.find((p) => p.id === persona) ?? CLIENT_PERSONAS[0];
  const resolvedIndustry = industry === "__custom__" ? customIndustry.trim() || "Своя сфера" : industry;

  const handleStart = async () => {
    setError(null);
    setStarting(true);

    const inlineCustom =
      useCustomScenario && (productName.trim() || targetAudience.trim() || productValue.trim())
        ? [
            productName.trim() ? `Продукт/услуга: ${productName.trim()}` : "",
            targetAudience.trim() ? `Целевая аудитория: ${targetAudience.trim()}` : "",
            productValue.trim() ? `УТП / средний чек / контекст: ${productValue.trim()}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : undefined;

    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          track: "sales",
          methodology,
          format,
          clientPersona: persona,
          domain: resolvedIndustry,
          difficulty,
          isExam,
          examMinutes,
          scenarioId: selectedScenarioId || undefined,
          customContext: inlineCustom,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить тренировку.");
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
        eyebrow="Направление 1 · Продажи и маркетинг"
        title="Тренажёр продаж по 12 методикам"
        description="Выберите фреймворк, сферу бизнеса, характер клиента и формат практики. AI смоделирует реалистичный диалог, проверит соблюдение каждого этапа методики и покажет улучшенный вариант ответа."
        actions={
          <Link href="/scenarios">
            <Button variant="secondary" size="sm">
              <FilePlus2 className="h-3.5 w-3.5" />
              Мои сценарии
            </Button>
          </Link>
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
          <Card>
            <CardHeader>
              <div>
                <CardTitle>1. Методика продаж и маркетинга</CardTitle>
                <CardDescription>AI будет контролировать соблюдение каждого шага выбранной формулы</CardDescription>
              </div>
              <Badge tone="accent" mono>
                12 методик
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                {METHODOLOGIES.map((item) => {
                  const selected = item.code === methodology;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setMethodology(item.code)}
                      className={cn(
                        "group relative flex flex-col items-start rounded-xl border p-3 text-left transition-all duration-150 cursor-pointer",
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]/50"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={cn(
                            "font-mono text-sm font-bold tracking-tight",
                            selected ? "text-[var(--accent)]" : "text-[var(--text-primary)]"
                          )}
                        >
                          {item.code}
                        </span>
                        {selected && (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--accent)] text-white dark:text-[#0d0f12]">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                      <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--text-secondary)]">
                        {item.formula}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">{activeMethodology.name}</div>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{activeMethodology.shortDescription}</p>
                  </div>
                  <Link href={`/knowledge/${activeMethodology.slug}`}>
                    <Button variant="ghost" size="sm">
                      <BookOpen className="h-3.5 w-3.5" />
                      Примеры
                    </Button>
                  </Link>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {activeMethodology.steps.map((step, index) => (
                    <div
                      key={step.key}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px]"
                    >
                      <span className="font-mono font-semibold text-[var(--accent)]">{index + 1}.</span>
                      <span className="font-medium text-[var(--text-primary)]">{step.name}</span>
                      <span className="text-[var(--text-tertiary)]">({step.ruName})</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>2. Формат тренировки</CardTitle>
                <CardDescription>Выберите сценарий взаимодействия с AI-клиентом</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SALES_FORMATS.map((item) => {
                  const selected = item.id === format;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFormat(item.id)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer",
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
                        <Badge tone={selected ? "accent" : "neutral"} mono>
                          {item.turns} ходов
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{item.shortDesc}</p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>3. Характер клиента</CardTitle>
                <CardDescription>Задаёт стиль возражений, тон реплик и порог убеждения</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {CLIENT_PERSONAS.map((item) => {
                  const selected = item.id === persona;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPersona(item.id)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer",
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]"
                      )}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">{item.label}</span>
                        {selected && <Badge tone="accent">Выбран</Badge>}
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.traits}</p>
                      <p className="mt-2 font-mono text-[11px] text-[var(--text-tertiary)]">{item.cue}</p>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>4. Контекст бизнеса, сложность и свой продукт</CardTitle>
                <CardDescription>Уточните отрасль, выберите сохранённый сценарий или опишите свой продукт</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="sales-industry">Сфера бизнеса</FieldLabel>
                  <Select id="sales-industry" value={industry} onChange={(e) => setIndustry(e.target.value)}>
                    {BUSINESS_INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                    <option value="__custom__">Указать свою сферу...</option>
                  </Select>
                  {industry === "__custom__" && (
                    <Input
                      className="mt-2"
                      placeholder="Например: Промышленная робототехника"
                      value={customIndustry}
                      onChange={(e) => setCustomIndustry(e.target.value)}
                    />
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="sales-difficulty" hint="Можно оставить адаптивным">
                    Уровень сложности
                  </FieldLabel>
                  <Select
                    id="sales-difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  >
                    {DIFFICULTY_LEVELS.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.label} — {lvl.hint}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {savedScenarios.length > 0 && (
                <div>
                  <FieldLabel htmlFor="sales-saved-sc">Выбрать из «Моих сценариев» (опционально)</FieldLabel>
                  <Select
                    id="sales-saved-sc"
                    value={selectedScenarioId}
                    onChange={(e) => setSelectedScenarioId(e.target.value)}
                  >
                    <option value="">Без сохранённого сценария</option>
                    {savedScenarios.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.title}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Задать свой продукт / услугу и целевую аудиторию
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      AI встроит ваш реальный продукт и сегмент ЛПР прямо в диалог
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={useCustomScenario}
                    onChange={(e) => setUseCustomScenario(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                  />
                </label>

                {useCustomScenario && (
                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor="custom-product">Продукт или услуга</FieldLabel>
                      <Input
                        id="custom-product"
                        placeholder="Например: Облачная CRM для стоматологий"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                      />
                    </div>
                    <div>
                      <FieldLabel htmlFor="custom-audience">Целевая аудитория (ЛПР)</FieldLabel>
                      <Input
                        id="custom-audience"
                        placeholder="Например: Владельцы клиник на 3–10 кресел"
                        value={targetAudience}
                        onChange={(e) => setTargetAudience(e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <FieldLabel htmlFor="custom-value">Ключевое УТП, средний чек или контекст</FieldLabel>
                      <Textarea
                        id="custom-value"
                        placeholder="Снижает неявки пациентов на 40%, внедрение за 3 дня, тариф от 19 000 ₽/мес..."
                        value={productValue}
                        onChange={(e) => setProductValue(e.target.value)}
                        className="min-h-[76px]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Параметры сессии</CardTitle>
                <CardDescription>Проверьте настройки перед запуском</CardDescription>
              </div>
              <Badge tone="accent" mono>
                {methodology}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Формат</dt>
                  <dd className="font-medium text-right text-[var(--text-primary)]">{activeFormat.label}</dd>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Клиент</dt>
                  <dd className="font-medium text-right text-[var(--text-primary)]">{activePersona.label}</dd>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Сфера</dt>
                  <dd className="font-medium text-right text-[var(--text-primary)] truncate max-w-[180px]">
                    {resolvedIndustry}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-1 border-b border-[var(--border-hairline)]">
                  <dt className="text-[var(--text-tertiary)]">Сложность</dt>
                  <dd className="font-mono font-medium text-right text-[var(--text-primary)]">
                    {DIFFICULTY_LEVELS.find((d) => d.id === difficulty)?.label}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 py-1">
                  <dt className="text-[var(--text-tertiary)]">Этапов проверки</dt>
                  <dd className="font-mono font-medium text-right text-[var(--text-primary)]">
                    {activeMethodology.steps.length} ({activeMethodology.steps.map((s) => s.name[0]).join("·")})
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
                        Жёсткий серверный таймер, без подсказок и промежуточных разборов — итог после завершения.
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
                    <span className="text-[11px] font-medium text-[var(--text-secondary)]">Лимит времени</span>
                    <div className="flex gap-1">
                      {[8, 12, 20].map((min) => (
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

              <Button variant="primary" size="lg" loading={starting} className="w-full" onClick={handleStart}>
                {starting
                  ? "AI генерирует задание..."
                  : isExam
                    ? "Начать экзамен"
                    : "Начать тренировку"}
                {!starting && <ArrowRight className="h-4 w-4" />}
              </Button>

              <div className="flex items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span>Поддерживаются текстовые и голосовые ответы с оценкой 0–100.</span>
              </div>
            </CardContent>
          </Card>

          <Card subtle className="p-4">
            <div className="flex items-start gap-2.5">
              {isExam ? (
                <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
              ) : (
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
              )}
              <div className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {isExam
                  ? "В режиме экзамена время контролируется на сервере. При истечении таймера сессия автоматически финализируется."
                  : "После каждого ответа AI проверит каждый этап методики, выставит балл 0–100 и покажет эталонный вариант."}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
