"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  LogOut,
  RefreshCw,
  Database,
} from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/layout/ThemeProvider";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, FieldLabel } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface ProfileUser {
  id: string;
  email: string | null;
  name: string;
  isGuest: boolean;
  roleGoal: string | null;
  adaptiveEnabled: boolean;
  adaptiveSalesLevel: string;
  adaptiveInterviewLevel: string;
  speechLang: string;
  preferredTheme: string;
  telegramLinked: boolean;
  telegramUsername: string | null;
  telegramLinkCode: string | null;
}

export function ProfileView() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [aiStatus, setAiStatus] = useState<{
    gemini: { configured: boolean; model: string };
    groq: { configured: boolean; model: string; whisperModel: string };
    telegramConfigured: boolean;
  } | null>(null);
  const [adaptiveInfo, setAdaptiveInfo] = useState<{
    sales: { level: string; recentAvg: number | null; progressPercent: number; hint: string };
    interview: { level: string; recentAvg: number | null; progressPercent: number; hint: string };
  } | null>(null);
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("Гость");
  const [roleGoal, setRoleGoal] = useState("");
  const [adaptiveEnabled, setAdaptiveEnabled] = useState(true);
  const [speechLang, setSpeechLang] = useState<"ru-RU" | "en-US">("ru-RU");
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/profile").then((res) => res.json()),
      fetch("/api/ai/status").then((res) => res.json()).catch(() => null),
    ])
      .then(([profileData, statusData]) => {
        if (!active) return;
        setDbConfigured(Boolean(profileData?.dbConfigured));
        if (profileData?.user) {
          setUser(profileData.user);
          setName(profileData.user.name || "Гость");
          setRoleGoal(profileData.user.roleGoal || "");
          setAdaptiveEnabled(Boolean(profileData.user.adaptiveEnabled));
          setSpeechLang(profileData.user.speechLang === "en-US" ? "en-US" : "ru-RU");
        }
        if (profileData?.adaptive) {
          setAdaptiveInfo(profileData.adaptive);
        }
        if (statusData?.providers) {
          setAiStatus({
            gemini: statusData.providers.gemini,
            groq: statusData.providers.groq,
            telegramConfigured: Boolean(statusData.telegramConfigured),
          });
        }
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить профиль.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          roleGoal: roleGoal.trim() || null,
          adaptiveEnabled,
          speechLang,
          preferredTheme: theme,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка сохранения настроек.");
        return;
      }
      if (data.user) setUser(data.user);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2400);
    } catch {
      setError("Сетевая ошибка при сохранении профиля.");
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateCode = async () => {
    setError(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerateTelegramCode: true }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setUser(data.user);
    } else if (!res.ok) {
      setError(data.error || "Не удалось обновить код привязки.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
    router.refresh();
  };

  const linkCode = user?.telegramLinkCode || "Подключите БД для генерации кода";

  const handleCopyCode = async () => {
    if (!user?.telegramLinkCode) return;
    try {
      await navigator.clipboard.writeText(user.telegramLinkCode);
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
          user && !user.isGuest ? (
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              Выйти
            </Button>
          ) : (
            <Link href="/auth">
              <Button variant="primary" size="sm">
                <LogIn className="h-3.5 w-3.5" />
                Привязать email / Войти
              </Button>
            </Link>
          )
        }
      />

      {dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <div>
            <div className="font-semibold">База данных ещё не подключена (`DATABASE_URL` не задан)</div>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Добавьте бесплатную строку подключения Neon Postgres или локального PostgreSQL в{" "}
              <code className="font-mono">.env.local</code> и выполните <code className="font-mono">npm run db:push</code>,
              чтобы сохранять профиль, аккаунт и сценарии в облачной БД.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-4 w-4 text-[var(--accent)]" />
                  Данные профиля
                </CardTitle>
                <CardDescription>
                  {user?.email ? `Аккаунт: ${user.email}` : "Используются AI для персонализации заданий и плана обучения"}
                </CardDescription>
              </div>
              <Badge tone={user && !user.isGuest ? "high" : "mid"}>
                {loading ? "Загрузка..." : user && !user.isGuest ? "Подтверждён" : "Гостевой режим"}
              </Badge>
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
                    <Input
                      id="prof-role"
                      placeholder="Например: Senior Frontend / B2B Sales"
                      value={roleGoal}
                      onChange={(e) => setRoleGoal(e.target.value)}
                    />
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
                    <span className="text-xs font-medium text-[var(--score-high)]">Сохранено в базе данных</span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-tertiary)]">
                      {dbConfigured ? "Подключено к PostgreSQL" : "Сохранение заработает после настройки DATABASE_URL"}
                    </span>
                  )}
                  <Button type="submit" variant="primary" size="sm" loading={saving} disabled={dbConfigured === false}>
                    Сохранить профиль
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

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
                  <span className="font-mono text-base font-bold uppercase text-[var(--text-primary)]">
                    {adaptiveInfo?.sales.level || user?.adaptiveSalesLevel || "middle"}
                  </span>
                  <Badge tone="neutral" mono>
                    {adaptiveInfo?.sales.recentAvg !== null && adaptiveInfo?.sales.recentAvg !== undefined
                      ? `Ср.: ${adaptiveInfo.sales.recentAvg}/100`
                      : "Автокалибровка"}
                  </Badge>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${adaptiveInfo?.sales.progressPercent ?? 25}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                  {adaptiveInfo?.sales.hint || "Пересчитывается автоматически после каждой завершённой сессии."}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3.5">
                <div className="text-[11px] text-[var(--text-tertiary)]">Собеседования</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold uppercase text-[var(--text-primary)]">
                    {adaptiveInfo?.interview.level || user?.adaptiveInterviewLevel || "middle"}
                  </span>
                  <Badge tone="neutral" mono>
                    {adaptiveInfo?.interview.recentAvg !== null && adaptiveInfo?.interview.recentAvg !== undefined
                      ? `Ср.: ${adaptiveInfo.interview.recentAvg}/100`
                      : "Автокалибровка"}
                  </Badge>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${adaptiveInfo?.interview.progressPercent ?? 25}%` }}
                  />
                </div>
                <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
                  {adaptiveInfo?.interview.hint ||
                    "При средних баллах ≥ 82 система повышает сложность и глубину уточнений."}
                </p>
              </div>
            </CardContent>
          </Card>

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
              <Badge tone={user?.telegramLinked ? "high" : "neutral"}>
                {user?.telegramLinked ? `@${user.telegramUsername || "linked"}` : "Не привязан"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Откройте встроенного Telegram-бота CALIBR и нажмите кнопку «Привязать веб-профиль», затем отправьте этот
                одноразовый код:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
                <span className="font-mono text-xs sm:text-sm font-bold tracking-wider text-[var(--text-primary)] truncate">
                  {linkCode}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {user?.telegramLinkCode && (
                    <>
                      <Button variant="ghost" size="icon" onClick={handleRegenerateCode} title="Обновить код">
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={handleCopyCode}>
                        {copiedCode ? (
                          <Check className="h-3.5 w-3.5 text-[var(--score-high)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedCode ? "Скопировано" : "Копировать"}
                      </Button>
                    </>
                  )}
                </div>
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
                {
                  name: "Neon / Local PostgreSQL (Drizzle ORM)",
                  status: dbConfigured ? "Подключено" : "Нет DATABASE_URL",
                  tone: (dbConfigured ? "high" : "mid") as "high" | "mid" | "neutral",
                },
                { name: "Auth (scrypt + HttpOnly JWT)", status: "Активно", tone: "high" as const },
                {
                  name: `Google Gemini (${aiStatus?.gemini.model || "gemini-4-hydrogen"})`,
                  status: aiStatus?.gemini.configured ? "Подключён" : "Нет GEMINI_API_KEY",
                  tone: (aiStatus?.gemini.configured ? "high" : "mid") as "high" | "mid" | "neutral",
                },
                {
                  name: `Groq Fallback & Whisper (${aiStatus?.groq.model || "llama-3.3-70b"})`,
                  status: aiStatus?.groq.configured ? "Подключён" : "Нет GROQ_API_KEY",
                  tone: (aiStatus?.groq.configured ? "high" : "mid") as "high" | "mid" | "neutral",
                },
                {
                  name: "Telegram Bot (Webhook / Polling)",
                  status: aiStatus?.telegramConfigured ? "Токен задан" : "Нет TELEGRAM_BOT_TOKEN",
                  tone: (aiStatus?.telegramConfigured ? "high" : "neutral") as "high" | "mid" | "neutral",
                },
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
