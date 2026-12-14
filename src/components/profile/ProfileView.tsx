"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  User,
  SlidersHorizontal,
  Send,
  Sun,
  Moon,
  Monitor,
  Mic,
  Copy,
  Check,
  Activity,
  LogIn,
} from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/layout/ThemeProvider";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, FieldLabel } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

export function ProfileView() {
  const { theme, setTheme } = useTheme();

  const [name, setName] = useState("Гость");
  const [roleGoal, setRoleGoal] = useState("Senior Frontend / B2B Tech Sales");
  const [adaptiveEnabled, setAdaptiveEnabled] = useState(true);
  const [speechLang, setSpeechLang] = useState<"ru-RU" | "en-US">("ru-RU");
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const linkCode = "LINK-84K2M9";

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(linkCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard unavailable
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
        eyebrow="Настройки аккаунта"
        title="Личный кабинет"
        description="Управляйте профилем, адаптивной сложностью, темой оформления, голосовым вводом и привязкой Telegram-бота."
        actions={
          <Link href="/auth">
            <Button variant="primary" size="sm">
              <LogIn className="h-3.5 w-3.5" />
              Привязать email / Войти
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-7">
          {/* Profile Form */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[var(--accent)]" />
                  Данные профиля
                </CardTitle>
                <CardDescription>Используются AI для персонализации заданий и плана обучения</CardDescription>
              </div>
              <Badge tone="mid">Гостевой режим</Badge>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="prof-name">Имя</FieldLabel>
                    <Input id="prof-name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <FieldLabel htmlFor="prof-role">Целевая роль / специализация</FieldLabel>
                    <Input id="prof-role" value={roleGoal} onChange={(e) => setRoleGoal(e.target.value)} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="prof-speech">Язык распознавания речи по умолчанию</FieldLabel>
                    <Select
                      id="prof-speech"
                      value={speechLang}
                      onChange={(e) => setSpeechLang(e.target.value as "ru-RU" | "en-US")}
                    >
                      <option value="ru-RU">Русский (RU)</option>
                      <option value="en-US">English (EN)</option>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <div className="flex w-full items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3 py-2 text-xs text-[var(--text-secondary)]">
                      <Mic className="h-3.5 w-3.5 text-[var(--accent)] shrink-0" />
                      <span>Web Speech API + серверный Whisper fallback</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  {savedNotice ? (
                    <span className="text-xs font-medium text-[var(--score-high)]">Настройки сохранены</span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-tertiary)]">
                      Автосохранение в PostgreSQL активируется на Шаге 5
                    </span>
                  )}
                  <Button type="submit" variant="primary" size="sm">
                    Сохранить профиль
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Adaptive Difficulty */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
                  Адаптивная сложность
                </CardTitle>
                <CardDescription>Автоматическая калибровка сложности заданий по скользящему среднему оценок</CardDescription>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={adaptiveEnabled}
                  onChange={(e) => setAdaptiveEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
                Включена
              </label>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[11px] text-[var(--text-tertiary)]">Продажи и маркетинг</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold text-[var(--text-primary)]">Middle</span>
                  <span className="font-mono text-xs text-[var(--score-high)]">Ср. балл: 80/100</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden">
                  <div className="h-full w-[80%] rounded-full bg-[var(--accent)]" />
                </div>
                <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                  Ещё 1 сессия ≥ 82 поднимет уровень до Senior.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[11px] text-[var(--text-tertiary)]">Собеседования</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold text-[var(--text-primary)]">Middle</span>
                  <span className="font-mono text-xs text-[var(--accent)]">Ср. балл: 75/100</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden">
                  <div className="h-full w-[75%] rounded-full bg-[var(--accent)]" />
                </div>
                <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                  Стабильный темп — система усиливает уточняющие вопросы.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Theme Selector */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Оформление интерфейса</CardTitle>
                <CardDescription>Переключение светлой, тёмной или системной темы без мерцания</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "light", label: "Светлая", icon: Sun },
                  { id: "dark", label: "Тёмная", icon: Moon },
                  { id: "system", label: "Системная", icon: Monitor },
                ] as { id: ThemeMode; label: string; icon: typeof Sun }[]
              ).map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border p-3.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right column: Telegram Link & System Status */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Send className="h-4 w-4 text-[var(--accent)]" />
                  Привязка Telegram-бота
                </CardTitle>
                <CardDescription>Общая история тренировок, ошибки и статистика между Web и Telegram</CardDescription>
              </div>
              <Badge tone="neutral">Не привязан</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Откройте встроенного Telegram-бота CALIBR и нажмите кнопку «Привязать веб-профиль» или передайте
                одноразовый код:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
                <span className="font-mono text-sm font-bold tracking-wider text-[var(--text-primary)]">
                  {linkCode}
                </span>
                <Button variant="ghost" size="sm" onClick={handleCopyCode}>
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-[var(--score-high)]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? "Скопировано" : "Копировать"}
                </Button>
              </div>
              <Link href="/integrations" className="block">
                <Button variant="secondary" size="sm" className="w-full">
                  Открыть настройки Telegram и API
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[var(--accent)]" />
                  Статус серверных модулей
                </CardTitle>
                <CardDescription>Диагностика подключений (ключи хранятся только на сервере)</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {[
                { name: "Neon Postgres (Drizzle ORM)", status: "Шаг 5", tone: "neutral" as const },
                { name: "Google Gemini 4 Hydrogen", status: "Шаг 6", tone: "neutral" as const },
                { name: "Groq Fallback + Whisper STT", status: "Шаг 6", tone: "neutral" as const },
                { name: "Telegram Webhook / Polling", status: "Шаг 9", tone: "neutral" as const },
              ].map((mod) => (
                <div
                  key={mod.name}
                  className="flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3 py-2"
                >
                  <span className="text-[var(--text-primary)] font-medium">{mod.name}</span>
                  <Badge tone={mod.tone} mono>
                    {mod.status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
