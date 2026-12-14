"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Send, Code2, Copy, Check, ExternalLink, Sparkles, Terminal, ArrowRight, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Textarea, FieldLabel } from "@/components/ui/Input";

type BotScreen = "menu" | "skill" | "question" | "summary";

interface GeneratedLinkResult {
  code: string;
  webUrl: string;
  telegramUrl: string;
  expiresAt: string;
}

export function IntegrationsView() {
  const [botScreen, setBotScreen] = useState<BotScreen>("menu");
  const [copiedCurl, setCopiedCurl] = useState(false);

  const [position, setPosition] = useState("Senior Frontend Engineer (Next.js / React)");
  const [matchPercent, setMatchPercent] = useState("64");
  const [missingSkills, setMissingSkills] = useState(
    "Next.js App Router caching, Core Web Vitals (LCP/INP), Web Security (CSP/XSS)"
  );
  const [vacancyDescription, setVacancyDescription] = useState(
    "Ищем Senior Frontend Engineer для высоконагруженного маркетплейса. Стек: Next.js 16, React 19, TypeScript, оптимизация производительности и кэширования."
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedLinkResult | null>(null);

  const parsedSkills = missingSkills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const curlExample = `curl -X POST https://<your-domain>/api/integrations/resume-gap \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(
    {
      position,
      matchPercent: Number(matchPercent) || 64,
      missingSkills: parsedSkills,
      vacancyDescription,
    },
    null,
    2
  )}'`;

  const handleCopyCurl = async () => {
    try {
      await navigator.clipboard.writeText(curlExample);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleGenerateReal = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/integrations/resume-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          position: position.trim(),
          matchPercent: Number(matchPercent) || 0,
          missingSkills: parsedSkills,
          vacancyDescription: vacancyDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось создать персональные ссылки.");
        return;
      }
      setResult(data);
    } catch {
      setError("Сетевая ошибка при вызове API.");
    } finally {
      setSubmitting(false);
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
        eyebrow="Telegram и внешний конструктор резюме"
        title="Интеграции CALIBR"
        description="Встроенный Telegram-бот с управлением полностью на inline-кнопках (Vercel webhook + локальный polling) и открытое API для мгновенного запуска тренировок по пробелам резюме."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-[var(--accent)]" />
                  Telegram-бот на inline-кнопках
                </CardTitle>
                <CardDescription>
                  Интерактивный превью-сценарий: управление без текстовых команд, ответы текстом или голосом
                </CardDescription>
              </div>
              <Badge tone="accent" mono>
                Zero-Commands
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] font-mono text-[11px] font-bold text-white dark:text-[#0d0f12]">
                      C
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[var(--text-primary)]">CALIBR Trainer Bot</div>
                      <div className="text-[10px] text-[var(--text-tertiary)]">grammy · PostgreSQL FSM</div>
                    </div>
                  </div>
                  <Badge tone="outline" mono>
                    {botScreen}
                  </Badge>
                </div>

                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)] space-y-2">
                  {botScreen === "menu" && (
                    <>
                      <div className="font-semibold">Главное меню CALIBR</div>
                      <p className="text-[var(--text-secondary)]">
                        Выберите направление тренировки, свою тему, очередь ошибок или пробелы резюме. Все действия — по
                        кнопкам ниже.
                      </p>
                    </>
                  )}
                  {botScreen === "skill" && (
                    <>
                      <div className="font-semibold">Выберите методику или навык</div>
                      <p className="text-[var(--text-secondary)]">
                        Доступны все 12 методик продаж, 5 форматов интервью и недостающие навыки из конструктора резюме.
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
                        Ответьте текстом или отправьте голосовое сообщение в чат.
                      </p>
                    </>
                  )}
                  {botScreen === "summary" && (
                    <>
                      <div className="font-semibold text-[var(--score-high)]">Тренировка завершена · 84/100</div>
                      <p className="text-[var(--text-secondary)]">
                        Итог сохранён в ваш профиль CALIBR. Откройте полный разбор в вебе или начните новую сессию.
                      </p>
                    </>
                  )}
                </div>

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
                        Ошибки / Пробелы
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
                    <button
                      type="button"
                      onClick={() => setBotScreen("menu")}
                      className="col-span-2 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-2 text-[11px] font-semibold text-[var(--accent)] cursor-pointer"
                    >
                      Новая тренировка
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3 text-[11px] text-[var(--text-secondary)] space-y-1">
                <div className="font-semibold text-[var(--text-primary)]">Деплой без доработок:</div>
                <div>
                  • Vercel Webhook: <code className="font-mono text-[10px]">POST /api/telegram/webhook</code>
                </div>
                <div>
                  • Регистрация webhook: <code className="font-mono text-[10px]">npm run bot:set-webhook</code>
                </div>
                <div>
                  • Локальный запуск: <code className="font-mono text-[10px]">npm run bot:dev</code> (long-polling)
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-[var(--accent)]" />
                  Открытое API конструктора резюме
                </CardTitle>
                <CardDescription>
                  Реальный вызов POST /api/integrations/resume-gap — сохраняет пакет пробелов в PostgreSQL и выдаёт
                  короткие ссылки
                </CardDescription>
              </div>
              <Badge tone="high" mono>
                POST /api/integrations/resume-gap
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3 text-xs text-[var(--score-low)]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleGenerateReal} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="sm:col-span-3">
                    <FieldLabel htmlFor="gap-pos">Должность (position)</FieldLabel>
                    <Input id="gap-pos" value={position} onChange={(e) => setPosition(e.target.value)} required />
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
                      required
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="gap-skills" hint="Через запятую">
                    Недостающие навыки (missingSkills)
                  </FieldLabel>
                  <Input
                    id="gap-skills"
                    value={missingSkills}
                    onChange={(e) => setMissingSkills(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="gap-vac">Описание вакансии (vacancyDescription)</FieldLabel>
                  <Textarea
                    id="gap-vac"
                    value={vacancyDescription}
                    onChange={(e) => setVacancyDescription(e.target.value)}
                    className="min-h-[80px]"
                    required
                  />
                </div>

                <Button type="submit" variant="primary" size="md" loading={submitting}>
                  <Sparkles className="h-4 w-4" />
                  {submitting ? "Создаю ссылки..." : "Отправить запрос и получить ссылки"}
                </Button>
              </form>

              {result && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Создан пакет <span className="font-mono text-[var(--accent)]">{result.code}</span>
                    </span>
                    <Badge tone="high" mono>
                      201 Created
                    </Badge>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                      <span className="font-mono text-[11px] text-[var(--text-primary)] truncate">{result.webUrl}</span>
                      <Link href={`/gap/${result.code}`}>
                        <Button variant="secondary" size="sm">
                          Открыть веб-тренажёр
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2">
                      <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate">
                        {result.telegramUrl}
                      </span>
                      <a href={result.telegramUrl} target="_blank" rel="noreferrer">
                        <Button variant="ghost" size="sm">
                          Telegram
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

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
