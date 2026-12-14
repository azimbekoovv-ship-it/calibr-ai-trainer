"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Send, Code2, Copy, Check, ExternalLink, Sparkles, Terminal, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Textarea, FieldLabel } from "@/components/ui/Input";

type BotScreen = "menu" | "skill" | "question" | "summary";

export function IntegrationsView() {
  const [botScreen, setBotScreen] = useState<BotScreen>("menu");
  const [copiedCurl, setCopiedCurl] = useState(false);

  // Resume Gap Sandbox
  const [position, setPosition] = useState("Senior Frontend Engineer (Next.js / React)");
  const [matchPercent, setMatchPercent] = useState("64");
  const [missingSkills, setMissingSkills] = useState(
    "Next.js App Router caching, Core Web Vitals (LCP/INP), Web Security (CSP/XSS)"
  );
  const [vacancyDescription, setVacancyDescription] = useState(
    "Ищем Senior Frontend Engineer для высоконагруженного маркетплейса. Стек: Next.js 16, React 19, TypeScript, оптимизация производительности и кэширования."
  );
  const [generatedCode, setGeneratedCode] = useState<string | null>("demo8k4p");

  const curlExample = `curl -X POST https://calibr.vercel.app/api/integrations/resume-gap \\
  -H "Content-Type: application/json" \\
  -d '{
    "position": "${position}",
    "matchPercent": ${Number(matchPercent) || 64},
    "missingSkills": ${JSON.stringify(
      missingSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )},
    "vacancyDescription": "${vacancyDescription.replace(/"/g, '\\"')}"
  }'`;

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlExample);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleGeneratePreview = (e: React.FormEvent) => {
    e.preventDefault();
    const randomCode = Math.random().toString(36).slice(2, 10);
    setGeneratedCode(randomCode);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Telegram и внешний конструктор резюме"
        title="Интеграции CALIBR"
        description="Встроенный Telegram-бот с управлением полностью на inline-кнопках (Vercel webhook + локальный polling) и открытое API для мгновенного запуска тренировок по пробелам резюме."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Interactive Telegram Bot Preview */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-[var(--accent)]" />
                  Telegram-бот на inline-кнопках
                </CardTitle>
                <CardDescription>
                  Интерактивный прототип: управление без текстовых команд, ответы текстом или голосом
                </CardDescription>
              </div>
              <Badge tone="accent" mono>
                Zero-Commands
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Mock Telegram Chat Frame */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] font-mono text-[11px] font-bold text-white dark:text-[#0d0f12]">
                      C
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">CALIBR Trainer Bot</div>
                      <div className="text-[10px] text-[var(--text-tertiary)]">бот · webhook на Vercel</div>
                    </div>
                  </div>
                  <Badge tone="outline" mono>
                    {botScreen}
                  </Badge>
                </div>

                {/* Bot Message Bubble */}
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)] space-y-2">
                  {botScreen === "menu" && (
                    <>
                      <div className="font-semibold">Добро пожаловать в CALIBR</div>
                      <p className="text-[var(--text-secondary)]">
                        Выберите направление тренировки, свою тему или откройте пробелы резюме. Все действия — по кнопкам
                        ниже.
                      </p>
                    </>
                  )}
                  {botScreen === "skill" && (
                    <>
                      <div className="font-semibold">Выберите конкретный навык или методику</div>
                      <p className="text-[var(--text-secondary)]">
                        Можно выбрать любую из 12 методик продаж, формат интервью или конкретный пробел из резюме.
                      </p>
                    </>
                  )}
                  {botScreen === "question" && (
                    <>
                      <div className="font-mono text-[10px] text-[var(--accent)]">PAS · СКЕПТИЧНЫЙ КЛИЕНТ · ШАГ 1/4</div>
                      <p>
                        «Мы уже пробовали внедрять CRM — команда её саботировала. Почему с вами будет иначе и зачем
                        платить 120 000 ₽/мес?»
                      </p>
                      <p className="text-[11px] text-[var(--text-tertiary)]">
                        Отправьте текстовый или голосовой ответ прямо в чат.
                      </p>
                    </>
                  )}
                  {botScreen === "summary" && (
                    <>
                      <div className="font-semibold text-[var(--score-high)]">Тренировка завершена · 84/100</div>
                      <p className="text-[var(--text-secondary)]">
                        Сильные стороны: оцифрована потеря лидов и снят риск внедрения. Зона роста: усилить закрывающий
                        CTA с конкретным временем.
                      </p>
                    </>
                  )}
                </div>

                {/* Inline Keyboard Buttons */}
                <div className="grid grid-cols-2 gap-1.5">
                  {botScreen === "menu" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setBotScreen("skill")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Продажи (12 методик)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("skill")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Собеседования
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("question")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Своя тема
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("skill")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Пробелы резюме
                      </button>
                    </>
                  )}

                  {botScreen === "skill" && (
                    <>
                      {["PAS", "AIDA", "PASTOR", "4P"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setBotScreen("question")}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 font-mono text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          Методика {m}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setBotScreen("menu")}
                        className="col-span-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        ← Главное меню
                      </button>
                    </>
                  )}

                  {botScreen === "question" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setBotScreen("question")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Подсказка
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("question")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Следующий вопрос
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("skill")}
                        className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Выбрать навык
                      </button>
                      <button
                        type="button"
                        onClick={() => setBotScreen("summary")}
                        className="rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-2 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
                      >
                        Завершить с итогами
                      </button>
                    </>
                  )}

                  {botScreen === "summary" && (
                    <>
                      <button
                        type="button"
                        onClick={() => setBotScreen("menu")}
                        className="col-span-2 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-2 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
                      >
                        Новая тренировка
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 text-[11px] text-[var(--text-secondary)] space-y-1">
                <div className="font-semibold text-[var(--text-primary)]">Деплой без доработок:</div>
                <div>
                  • Production (Vercel): <code className="font-mono text-[10px]">POST /api/telegram/webhook</code>
                </div>
                <div>
                  • Локальный запуск: <code className="font-mono text-[10px]">npm run bot:dev</code> (long-polling)
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Open Resume Gap API Docs + Sandbox */}
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-[var(--accent)]" />
                  Открытое API конструктора резюме
                </CardTitle>
                <CardDescription>
                  Принимает должность, процент совпадения, недостающие навыки и описание вакансии — возвращает короткие
                  ссылки на веб-тренажёр и Telegram-бот
                </CardDescription>
              </div>
              <Badge tone="high" mono>
                POST /api/integrations/resume-gap
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleGeneratePreview} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-3">
                    <FieldLabel htmlFor="gap-pos">Должность (position)</FieldLabel>
                    <Input id="gap-pos" value={position} onChange={(e) => setPosition(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="gap-pct">Совпадение (%)</FieldLabel>
                    <Input
                      id="gap-pct"
                      type="number"
                      min={0}
                      max={100}
                      value={matchPercent}
                      onChange={(e) => setMatchPercent(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="gap-skills" hint="Через запятую">
                    Недостающие навыки (missingSkills)
                  </FieldLabel>
                  <Input id="gap-skills" value={missingSkills} onChange={(e) => setMissingSkills(e.target.value)} />
                </div>

                <div>
                  <FieldLabel htmlFor="gap-vac">Описание вакансии (vacancyDescription)</FieldLabel>
                  <Textarea
                    id="gap-vac"
                    value={vacancyDescription}
                    onChange={(e) => setVacancyDescription(e.target.value)}
                    className="min-h-[80px]"
                  />
                </div>

                <Button type="submit" variant="primary" size="md">
                  <Sparkles className="h-4 w-4" />
                  Сгенерировать персональные ссылки
                </Button>
              </form>

              {generatedCode && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Результат (код <span className="font-mono text-[var(--accent)]">{generatedCode}</span>)
                    </span>
                    <Badge tone="accent" mono>
                      201 Created
                    </Badge>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                      <span className="font-mono text-[11px] text-[var(--text-primary)] truncate">
                        /gap/{generatedCode}
                      </span>
                      <Link href={`/gap/${generatedCode}`}>
                        <Button variant="secondary" size="sm">
                          Открыть веб-тренажёр
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate">
                        https://t.me/calibr_trainer_bot?start=gap_{generatedCode}
                      </span>
                      <Badge tone="neutral">
                        <ExternalLink className="h-3 w-3" />
                        Telegram Deep-Link
                      </Badge>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* cURL Documentation Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[var(--text-secondary)]" />
                <CardTitle className="text-sm">Пример интеграции (cURL)</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={handleCopyCurl}>
                {copiedCurl ? <Check className="h-3.5 w-3.5 text-[var(--score-high)]" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCurl ? "Скопировано" : "Копировать"}
              </Button>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-xl bg-[#111318] p-4 font-mono text-[11px] leading-relaxed text-[#e5e7eb]">
                {curlExample}
              </pre>
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
