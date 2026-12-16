"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  FilePlus2,
  RotateCcw,
  Map,
  BookOpen,
  History,
  Send,
  User,
  Sun,
  Moon,
  Menu,
  X,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useTheme } from "./ThemeProvider";
import { Button } from "@/components/ui/Button";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  meta?: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Практика",
    items: [
      { href: "/", label: "Дашборд", icon: LayoutDashboard },
      { href: "/sales", label: "Продажи и маркетинг", icon: TrendingUp, meta: "12" },
      { href: "/interviews", label: "Собеседования", icon: Briefcase, meta: "5" },
      { href: "/scenarios", label: "Мои сценарии", icon: FilePlus2 },
    ],
  },
  {
    title: "Развитие",
    items: [
      { href: "/mistakes", label: "Работа над ошибками", icon: RotateCcw },
      { href: "/plan", label: "План обучения", icon: Map },
      { href: "/knowledge", label: "База знаний", icon: BookOpen },
      { href: "/history", label: "История тренировок", icon: History },
    ],
  },
  {
    title: "Подключения",
    items: [
      { href: "/integrations", label: "Telegram и API", icon: Send },
      { href: "/profile", label: "Личный кабинет", icon: User },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  "/": "Обзор и прогресс",
  "/sales": "Тренажёр продаж и маркетинга",
  "/interviews": "Подготовка к собеседованиям",
  "/scenarios": "Мои сценарии",
  "/mistakes": "Работа над ошибками",
  "/plan": "Персональный AI-план",
  "/knowledge": "База знаний и методики",
  "/history": "История тренировок",
  "/integrations": "Telegram-бот и Resume Gap API",
  "/profile": "Личный кабинет",
  "/auth": "Вход и сохранение прогресса",
};

function BrandLogo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors group-hover:border-[var(--accent)]">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="8" cy="8" r="1.6" fill="var(--accent)" />
          <path d="M8 1V3.2M8 12.8V15M1 8H3.2M12.8 8H15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span className="text-[14px] font-bold tracking-[0.06em] text-[var(--text-primary)]">CALIBR</span>
        <span className="text-[10px] font-medium text-[var(--text-tertiary)] mt-0.5">AI-тренажёр навыков</span>
      </div>
    </Link>
  );
}

function resolvePageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith("/session/")) return "Активная тренировка";
  if (pathname.startsWith("/knowledge/")) return "База знаний";
  if (pathname.startsWith("/history/")) return "Разбор тренировки";
  if (pathname.startsWith("/gap/")) return "Тренировка по пробелам резюме";
  return "CALIBR";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userSummary, setUserSummary] = useState<{
    name: string;
    isGuest: boolean;
    adaptiveLevel: string;
  }>({ name: "Гость", isGuest: true, adaptiveLevel: "Middle" });

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.user) return;
        const levelRaw = data.user.adaptiveSalesLevel || "middle";
        setUserSummary({
          name: data.user.name || "Гость",
          isGuest: Boolean(data.user.isGuest),
          adaptiveLevel: levelRaw.charAt(0).toUpperCase() + levelRaw.slice(1),
        });
      })
      .catch(() => {
        // Ignore offline/bootstrap fetch failure
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  const isStandalone = pathname === "/auth";
  if (isStandalone) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)]">
        <header className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Переключить тему">
              {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Link href="/">
              <Button variant="secondary" size="sm">
                На дашборд
              </Button>
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">{children}</main>
      </div>
    );
  }

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <BrandLogo />
        {onNavigate && (
          <Button variant="ghost" size="icon" onClick={onNavigate} aria-label="Закрыть меню">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Основная навигация">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
              {group.title}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors duration-150",
                        active
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.meta && (
                        <span
                          className={cn(
                            "font-mono text-[10px] px-1.5 py-0.5 rounded",
                            active
                              ? "bg-[var(--bg-surface)] text-[var(--accent)]"
                              : "bg-[var(--bg-subtle)] text-[var(--text-tertiary)]"
                          )}
                        >
                          {item.meta}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border-hairline)] p-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
              Адаптивный уровень
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              {userSummary.adaptiveLevel}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{
                width:
                  userSummary.adaptiveLevel.toLowerCase() === "expert"
                    ? "100%"
                    : userSummary.adaptiveLevel.toLowerCase() === "senior"
                      ? "75%"
                      : userSummary.adaptiveLevel.toLowerCase() === "junior"
                        ? "25%"
                        : "50%",
              }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
            <span>{userSummary.isGuest ? "Гостевой режим" : userSummary.name}</span>
            <Link
              href={userSummary.isGuest ? "/auth" : "/profile"}
              onClick={onNavigate}
              className="text-[var(--accent)] hover:underline font-medium"
            >
              {userSummary.isGuest ? "Войти" : "Профиль"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[272px] max-w-[82vw] bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] h-full shadow-[var(--shadow-elevated)]">
            {renderNavContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Открыть меню"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {resolvePageTitle(pathname)}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/sales" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm">
                Новая тренировка
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              title={resolvedTheme === "dark" ? "Светлая тема" : "Тёмная тема"}
              aria-label="Переключить тему"
            >
              {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Link
              href="/profile"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-soft)] font-mono text-[10px] font-semibold text-[var(--accent)] uppercase">
                {userSummary.name.slice(0, 1)}
              </span>
              <span className="hidden md:inline max-w-[110px] truncate">{userSummary.name}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
