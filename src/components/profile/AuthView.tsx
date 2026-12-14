"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, CheckCircle2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, FieldLabel } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";

export function AuthView() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload = mode === "register" ? { name, email, password } : { email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Не удалось выполнить операцию.");
        return;
      }

      setSuccess(
        mode === "register"
          ? data.upgradedGuest
            ? "Аккаунт создан, ваш гостевой прогресс успешно перенесён."
            : "Аккаунт создан. Перенаправляем в личный кабинет..."
          : "Вход выполнен. Перенаправляем в личный кабинет..."
      );
      router.push("/profile");
      router.refresh();
    } catch {
      setError("Сетевая ошибка. Проверьте, что сервер запущен.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start"
    >
      <div className="lg:col-span-6 space-y-5 lg:pt-4">
        <Badge tone="accent" mono>
          CALIBR ACCOUNT
        </Badge>
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-tight">
          Сохраняйте прогресс между браузером и Telegram
        </h1>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Вы можете начать тренироваться сразу в гостевом режиме. Привязка email и пароля сохранит всю историю
          тренировок, очередь ошибок, персональный AI-план и синхронизирует сессии из Telegram-бота.
        </p>

        <ul className="space-y-3 pt-2">
          {[
            "Единая история тренировок Web + Telegram-бот",
            "Адаптивная сложность и очередь повторения слабых тем",
            "Безопасное хранение паролей (scrypt) и HttpOnly JWT-сессий",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-xs text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--score-high)] mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2">
          <Button variant="secondary" size="md" onClick={() => router.push("/")}>
            Продолжить как гость
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card className="lg:col-span-6">
        <CardHeader className="flex-col sm:flex-row sm:items-center">
          <div>
            <CardTitle>{mode === "register" ? "Создать аккаунт" : "Войти в аккаунт"}</CardTitle>
            <CardDescription>
              {mode === "register"
                ? "Текущий гостевой прогресс перенесётся автоматически"
                : "Введите email и пароль от вашего профиля CALIBR"}
            </CardDescription>
          </div>
          <Tabs
            value={mode}
            onChange={(next) => {
              setMode(next);
              setError(null);
              setSuccess(null);
            }}
            options={[
              { value: "register", label: "Регистрация" },
              { value: "login", label: "Вход" },
            ]}
          />
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <FieldLabel htmlFor="auth-name">Имя</FieldLabel>
                <Input
                  id="auth-name"
                  placeholder="Например: Алексей"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <FieldLabel htmlFor="auth-email">Email</FieldLabel>
              <Input
                id="auth-email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <FieldLabel htmlFor="auth-pass" hint="Минимум 8 символов">
                Пароль
              </FieldLabel>
              <Input
                id="auth-pass"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3 text-xs text-[var(--score-low)]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-2 rounded-lg border border-[var(--score-high)] bg-[var(--score-high-soft)] p-3 text-xs text-[var(--score-high)]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              {mode === "register" ? "Создать аккаунт и сохранить прогресс" : "Войти"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-tertiary)] pt-1">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>API-ключи и пароли хранятся строго на серверной стороне</span>
            </div>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
