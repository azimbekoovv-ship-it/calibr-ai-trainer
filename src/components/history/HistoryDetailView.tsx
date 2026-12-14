"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Printer,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  User,
  Bot,
} from "lucide-react";
import { PREVIEW_HISTORY_SESSIONS } from "./HistoryListView";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreBadge, ScoreRing } from "@/components/ui/ScoreRing";

const PREVIEW_TURNS = [
  {
    turn: 1,
    prompt:
      "Клиент (Скептичный): «Мы уже смотрели похожие CRM. Выглядит дорого, а команда точно не захочет переучиваться. Зачем нам менять процесс сейчас?»",
    userAnswer:
      "Понимаю скепсис. По нашей статистике отделы из 10 менеджеров теряют до 25% заявок из-за забытых перезвонов — это около 1,4 млн ₽ выручки в месяц. Внедрение занимает 4 дня без остановки продаж. Давайте проведём 20-минутный аудит вашей текущей воронки в четверг.",
    score: 88,
    improvedAnswer:
      "Справедливое сомнение — переучивать команду ради «красивого интерфейса» действительно нет смысла (Problem). Но по нашему аудиту в B2B-отделах на 10 человек теряется 24–30% тёплых лидов между 1-м и 2-м касанием — при вашем чеке это 1,5+ млн ₽ упущенной выручки ежемесячно (Agitate). Мы запускаем пилот на 2 менеджерах за 3 дня без миграции всей базы — если за 14 дней не увидите роста конверсии, просто отключим (Solve). Удобно созвониться на 15 минут в четверг в 11:00?",
  },
  {
    turn: 2,
    prompt:
      "Клиент: «Хорошо, но кто гарантирует, что эти 2 менеджера вообще будут заполнять карточки, а не саботировать пилот?»",
    userAnswer:
      "Система сама подтягивает звонки и сообщения из мессенджеров, менеджерам почти не нужно ничего заполнять вручную, плюс мы проводим 30-минутный онбординг.",
    score: 84,
    improvedAnswer:
      "Именно из-за ручного заполнения саботируется 80% CRM (Problem). В нашем пилоте менеджеру не нужно вбивать заметки вручную: телефония, Telegram и почта логируются автоматически, а AI сам заполняет резюме звонка и ставит следующую задачу (Solve). На старте наш внедренец 3 дня ведёт двух пилотных менеджеров в чате, чтобы снять любые барьеры. Зафиксируем старт пилота на понедельник?",
  },
];

export function HistoryDetailView({ sessionId }: { sessionId: string }) {
  const session =
    PREVIEW_HISTORY_SESSIONS.find((s) => s.id === sessionId) ?? PREVIEW_HISTORY_SESSIONS[0];

  const handleExportMarkdown = () => {
    const md = [
      `# Отчёт тренировки CALIBR — ${session.title}`,
      `- Направление: ${session.track === "sales" ? "Продажи и маркетинг" : "Собеседования"}`,
      `- Формат: ${session.formatLabel}`,
      session.methodology ? `- Методика: ${session.methodology}` : "",
      `- Итоговая оценка: ${session.score}/100`,
      `- Дата: ${session.dateLabel}`,
      "",
      "## Сильные стороны",
      ...session.strengths.map((s) => `- ${s}`),
      "",
      "## Зоны роста",
      ...session.weaknesses.map((w) => `- ${w}`),
      "",
      "## Ход сессии",
      ...PREVIEW_TURNS.flatMap((t) => [
        `### Шаг ${t.turn} (${t.score}/100)`,
        `**Задание:** ${t.prompt}`,
        `**Ваш ответ:** ${t.userAnswer}`,
        `**Улучшенный вариант:** ${t.improvedAnswer}`,
        "",
      ]),
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `calibr-report-${session.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow={`Разбор сессии · ${session.dateLabel}`}
        title={session.title}
        description={`${session.subtitle} · ${session.formatLabel} · Уровень: ${session.difficulty}`}
        actions={
          <>
            <Link href="/history">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                К истории
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleExportMarkdown}>
              <Download className="h-3.5 w-3.5" />
              Markdown
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Печать
            </Button>
            <Link href={session.track === "sales" ? `/sales?methodology=${session.methodology ?? "PAS"}` : "/interviews"}>
              <Button variant="primary" size="sm">
                <RotateCcw className="h-3.5 w-3.5" />
                Повторить
              </Button>
            </Link>
          </>
        }
      />

      {/* Summary Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 flex items-center gap-4">
          <ScoreRing score={session.score} size={78} strokeWidth={6} />
          <div className="space-y-1">
            <div className="flex flex-wrap gap-1.5">
              {session.methodology && (
                <Badge tone="accent" mono>
                  {session.methodology}
                </Badge>
              )}
              {session.isExam && <Badge tone="mid">Экзамен</Badge>}
            </div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">Итоговый балл сессии</div>
            <p className="text-xs text-[var(--text-secondary)]">
              Пройдено {session.turns} шагов · Канал: {session.channel === "telegram" ? "Telegram" : "Web"}
            </p>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-high)] mb-2">
            <CheckCircle2 className="h-4 w-4" />
            Сильные стороны
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {session.strengths.map((s) => (
              <li key={s} className="leading-relaxed">
                • {s}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-mid)] mb-2">
            <AlertTriangle className="h-4 w-4" />
            Точки усиления
          </div>
          <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
            {session.weaknesses.map((w) => (
              <li key={w} className="leading-relaxed">
                • {w}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Turn-by-turn transcript */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Пошаговый разбор диалога
        </h3>
        {PREVIEW_TURNS.map((t) => (
          <Card key={t.turn}>
            <CardHeader>
              <div>
                <CardTitle>Шаг {t.turn}</CardTitle>
                <CardDescription>Контекст задания, ваш ответ и эталонная версия AI</CardDescription>
              </div>
              <ScoreBadge score={t.score} />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5">
                <Bot className="h-4 w-4 shrink-0 text-[var(--text-secondary)] mt-0.5" />
                <p className="text-xs leading-relaxed text-[var(--text-primary)]">{t.prompt}</p>
              </div>

              <div className="flex gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                <User className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--text-secondary)]">Ваш ответ</div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">{t.userAnswer}</p>
                </div>
              </div>

              <div className="flex gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)] mt-0.5" />
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[var(--accent)]">Улучшенный вариант (95+/100)</div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">{t.improvedAnswer}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </motion.div>
  );
}
