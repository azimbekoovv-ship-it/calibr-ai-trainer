"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { RotateCcw, CheckCircle2, ChevronDown, ChevronUp, ArrowRight, Sparkles, Clock } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { ScoreBadge } from "@/components/ui/ScoreRing";
import { EmptyState } from "@/components/ui/EmptyState";

interface MistakeItemUI {
  id: string;
  track: "sales" | "interview";
  topicLabel: string;
  tag: string;
  status: "open" | "in_progress" | "mastered";
  firstScore: number;
  bestScore: number;
  attempts: number;
  dueLabel: string;
  promptSnapshot: string;
  userAnswerSnapshot: string;
  improvedAnswer: string;
  launchHref: string;
}

const INITIAL_MISTAKES: MistakeItemUI[] = [
  {
    id: "mk-1",
    track: "sales",
    topicLabel: "PASTOR: усиление боли (Amplify) без давления",
    tag: "PASTOR",
    status: "open",
    firstScore: 54,
    bestScore: 61,
    attempts: 2,
    dueLabel: "Повторить сегодня",
    promptSnapshot:
      "Клиент (Сомневающийся): «Мы в целом справляемся таблицами, не уверен, что сейчас удачный момент внедрять новую систему».",
    userAnswerSnapshot:
      "Таблицы уже устарели, с нашей системой вы будете работать намного быстрее и современнее. Давайте подключим демо.",
    improvedAnswer:
      "Понимаю, таблицы на старте действительно выручают (Problem). Но при росте команды выше 8 человек ручная сверка отнимает до 12 часов руководителя каждую неделю и приводит к ошибкам в остатках на 300–500 тыс. ₽ (Amplify). В похожей компании мы перевели только один отдел за 5 дней без остановки работы (Story), и за месяц они вернули 42 часа времени (Transformation). Предлагаю бесплатный пилот на 1 участке без оплаты лицензии (Offer) — удобно посмотреть в четверг в 15:00? (Response)",
    launchHref: "/session/mistake-pastor?track=sales&methodology=PASTOR&format=objections&persona=hesitant",
  },
  {
    id: "mk-2",
    track: "interview",
    topicLabel: "Поиск Race Condition и утечек в React useEffect",
    tag: "Поиск ошибок",
    status: "in_progress",
    firstScore: 52,
    bestScore: 68,
    attempts: 2,
    dueLabel: "Повторить сегодня",
    promptSnapshot:
      "Найдите все дефекты в клиентском хуке useUserProfile(userId) и предложите исправленную реализацию.",
    userAnswerSnapshot: "Нужно добавить userId в массив зависимостей useEffect и добавить catch для ошибок.",
    improvedAnswer:
      "1) Добавить userId в зависимости useEffect; 2) Использовать AbortController и отменять предыдущий запрос в cleanup-функции, чтобы исключить race condition; 3) Проверять res.ok перед res.json(); 4) Гарантировать сброс loading в finally только для актуального (не отменённого) запроса.",
    launchHref: "/session/mistake-bugfix?track=interview&format=bug_fix&specialization=Senior+Frontend+Engineer",
  },
  {
    id: "mk-3",
    track: "sales",
    topicLabel: "Отработка «Дорого» с агрессивным клиентом по 4P",
    tag: "4P",
    status: "open",
    firstScore: 59,
    bestScore: 64,
    attempts: 1,
    dueLabel: "Через 1 день",
    promptSnapshot:
      "Клиент (Агрессивный): «Ваши конкуренты предлагают в два раза дешевле. За что вы вообще просите такие деньги?»",
    userAnswerSnapshot: "У нас выше качество и поддержка 24/7, можем обсудить скидку 10% при оплате за год.",
    improvedAnswer:
      "Давайте разложим цену на реальный итог, а не строку в смете (Picture). Мы гарантируем отгрузку за 24 часа с компенсацией любых штрафов по договору (Promise). У конкурентов в базовом тарифе не включены маркировка и SLA — по опыту 14 перешедших к нам селлеров скрытые доплаты и штрафы выходили дороже нашего тарифа на 28% (Prove). Пришлите вчерашний акт от текущего подрядчика — за 15 минут сравним итоговую стоимость владения (Push).",
    launchHref: "/session/mistake-4p?track=sales&methodology=4P&format=objections&persona=aggressive",
  },
  {
    id: "mk-4",
    track: "sales",
    topicLabel: "Перевод технических свойств в бизнес-выгоду (FAB)",
    tag: "FAB",
    status: "mastered",
    firstScore: 63,
    bestScore: 88,
    attempts: 3,
    dueLabel: "Закрыто · ≥ 80",
    promptSnapshot: "Презентуйте функцию ролевого доступа и аудита действий финансовому директору.",
    userAnswerSnapshot: "У нас есть гибкий RBAC и логи всех действий пользователей с экспортом в CSV.",
    improvedAnswer:
      "Гранулярный RBAC и неизменяемый журнал аудита (Feature) позволяют за 10 секунд проследить любое изменение скидки или отгрузку (Advantage), что снимает риск финансовых злоупотреблений и ускоряет прохождение ежегодного аудита в 3 раза (Benefit).",
    launchHref: "/session/mistake-fab?track=sales&methodology=FAB&format=presentation&persona=skeptical",
  },
];

export function MistakesView() {
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "mastered" | "all">("active");
  const [expandedId, setExpandedId] = useState<string | null>("mk-1");

  const activeCount = INITIAL_MISTAKES.filter((m) => m.status !== "mastered").length;
  const masteredCount = INITIAL_MISTAKES.filter((m) => m.status === "mastered").length;

  const filtered = INITIAL_MISTAKES.filter((m) => {
    if (tab === "active") return m.status !== "mastered";
    if (tab === "mastered") return m.status === "mastered";
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Закрепление слабых зон"
        title="Работа над ошибками и повторение"
        description="Ответы с оценкой ниже 70/100 автоматически попадают в очередь интервального повторения. Тема закрывается, когда вы повторно проходите её на ≥ 80 баллов."
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => router.push(INITIAL_MISTAKES[0].launchHref)}
          >
            <RotateCcw className="h-4 w-4" />
            Начать спринт повторения
          </Button>
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">На повторении</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--score-low)]">{activeCount}</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Оценка ниже 70/100</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Закрыто тем</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--score-high)]">{masteredCount}</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">Достигнуто ≥ 80/100</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Средний прирост</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--accent)]">+16.5</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">баллов после повтора</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-[var(--text-secondary)]">Порог закрытия</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-[var(--text-primary)]">80+</div>
          <div className="mt-1 text-[11px] text-[var(--text-tertiary)]">по 100-балльной шкале</div>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { value: "active", label: "К повторению", count: activeCount },
          { value: "mastered", label: "Закрытые", count: masteredCount },
          { value: "all", label: "Все", count: INITIAL_MISTAKES.length },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Все слабые темы закрыты"
          description="Отличный результат — в очереди повторения нет открытых ошибок."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const expanded = expandedId === item.id;
            const delta = item.bestScore - item.firstScore;
            return (
              <Card key={item.id}>
                <CardHeader className="flex-col sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={item.status === "mastered" ? "high" : "mid"}>
                        {item.status === "mastered" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {item.dueLabel}
                      </Badge>
                      <Badge tone="neutral" mono>
                        {item.tag}
                      </Badge>
                      <span className="text-[11px] text-[var(--text-tertiary)]">
                        {item.track === "sales" ? "Продажи" : "Собеседования"} · Попыток: {item.attempts}
                      </span>
                    </div>
                    <CardTitle>{item.topicLabel}</CardTitle>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-[11px] text-[var(--text-tertiary)]">Было:</span>
                      <ScoreBadge score={item.firstScore} />
                      <span className="text-[var(--text-tertiary)]">→</span>
                      <ScoreBadge score={item.bestScore} />
                      {delta > 0 && <span className="font-mono text-[11px] font-semibold text-[var(--score-high)]">+{delta}</span>}
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setExpandedId(expanded ? null : item.id)}>
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      Разбор
                    </Button>
                    <Button variant="primary" size="sm" onClick={() => router.push(item.launchHref)}>
                      Пересдать
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardHeader>

                {expanded && (
                  <CardContent className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--text-primary)]">Исходная ситуация: </span>
                      {item.promptSnapshot}
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-low-soft)]/50 p-3.5 space-y-1">
                        <div className="text-[11px] font-semibold text-[var(--score-low)]">Ваш прошлый ответ</div>
                        <p className="text-xs leading-relaxed text-[var(--text-primary)]">{item.userAnswerSnapshot}</p>
                      </div>
                      <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)]/50 p-3.5 space-y-1">
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)]">
                          <Sparkles className="h-3 w-3" />
                          Эталонный вариант AI
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-primary)]">{item.improvedAnswer}</p>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
