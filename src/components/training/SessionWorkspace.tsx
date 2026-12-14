"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Flag,
  Lightbulb,
  Send,
  User,
  Bot,
  Mic,
  CheckCircle2,
  Circle,
  RotateCcw,
} from "lucide-react";
import {
  METHODOLOGY_MAP,
  CLIENT_PERSONAS,
  SALES_FORMATS,
  type MethodologyCode,
  type ClientPersona,
  type SalesFormat,
} from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Input";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { ExamTimer } from "./ExamTimer";
import { EvaluationPanel, type TurnEvaluation } from "./EvaluationPanel";
import { QuizView, type QuizQuestion } from "./QuizView";
import { BugFixEditor, type BugFixTask } from "./BugFixEditor";
import { VoiceButton } from "./VoiceButton";
import { cn } from "@/lib/utils/cn";

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  inputMode?: "text" | "voice";
  turn: number;
}

const PREVIEW_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: "q1",
    topic: "Next.js App Router · Кэширование",
    question:
      "Какое поведение происходит по умолчанию при вызове fetch() внутри Server Component в Next.js 16 без явных опций кэширования?",
    correctOptionId: "b",
    options: [
      {
        id: "a",
        label: "Результат кэшируется навсегда (force-cache), пока не будет пересобран проект.",
        explanation: "Это было поведением Next.js 13/14, но начиная с Next.js 15+ по умолчанию fetch не кэшируется.",
      },
      {
        id: "b",
        label: "Запрос выполняется динамически без кэширования по умолчанию (no-store), если кэш не включён явно.",
        explanation: "Верно: кэширование в современных версиях Next.js включается явно через cache: 'force-cache', next.revalidate или use cache.",
      },
      {
        id: "c",
        label: "Запрос выполняется только на клиенте после гидрации.",
        explanation: "Неверно: Server Components исполняются исключительно на сервере.",
      },
      {
        id: "d",
        label: "Next.js автоматически кэширует запрос ровно на 60 секунд.",
        explanation: "Неверно: интервал revalidation задаётся разработчиком явно.",
      },
    ],
  },
  {
    id: "q2",
    topic: "PostgreSQL · Индексы",
    question:
      "В таблице orders есть составной B-Tree индекс (user_id, created_at DESC). Какой запрос сможет эффективно использовать этот индекс без полного сканирования?",
    correctOptionId: "c",
    options: [
      {
        id: "a",
        label: "SELECT * FROM orders WHERE created_at > now() - interval '7 days';",
        explanation: "Неверно: фильтрация только по второму столбцу B-Tree индекса не использует его ведущий ключ.",
      },
      {
        id: "b",
        label: "SELECT * FROM orders WHERE LOWER(status) = 'paid';",
        explanation: "Неверно: столбец status вообще не входит в индекс.",
      },
      {
        id: "c",
        label: "SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20;",
        explanation: "Верно: используется ведущий ключ user_id и предсортированный порядок created_at DESC для быстрого LIMIT 20.",
      },
      {
        id: "d",
        label: "SELECT COUNT(*) FROM orders WHERE amount > 1000;",
        explanation: "Неверно: столбец amount не индексирован данным индексом.",
      },
    ],
  },
];

const PREVIEW_BUGFIX_TASK: BugFixTask = {
  title: "Поиск ошибок в React-хуке загрузки профиля пользователя",
  language: "TypeScript / React",
  context:
    "Найдите все ошибки (race condition, утечки состояния, обработка HTTP-ошибок и зависимости эффекта) и предложите исправленную версию.",
  code: `export function useUserProfile(userId: string) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch("/api/users/" + userId)
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      });
  }, []);

  return { data, loading };
}`,
};

function buildInitialPrompt(params: {
  track: "sales" | "interview";
  methodology: MethodologyCode;
  salesFormat: SalesFormat;
  persona: ClientPersona;
  industry: string;
  product?: string;
  interviewFormat: InterviewFormat;
  specialization: string;
}): string {
  if (params.track === "sales") {
    const personaObj = CLIENT_PERSONAS.find((p) => p.id === params.persona) ?? CLIENT_PERSONAS[0];
    const prodLabel = params.product ? `«${params.product}»` : `вашего решения в сфере «${params.industry}»`;
    if (params.salesFormat === "copywriting") {
      return `Задание (${params.methodology}): напишите продающий текст для первого экрана / холодного письма по продукту ${prodLabel}. Целевой сегмент настроен ${personaObj.label.toLowerCase()}. Обязательно пройдите каждый шаг формулы ${METHODOLOGY_MAP[params.methodology].formula}.`;
    }
    if (params.salesFormat === "objections") {
      return `Клиент (${personaObj.label}): «Слушайте, мы уже смотрели похожие решения для ${params.industry}. Выглядит дорого, а команда точно не захочет переучиваться. Зачем нам менять текущий процесс прямо сейчас?»\n\nОтработайте возражение, используя структуру ${params.methodology}.`;
    }
    if (params.salesFormat === "presentation") {
      return `Клиент (${personaObj.label}): «У меня ровно 3 минуты перед советом директоров. Презентуйте ${prodLabel} так, чтобы я понял, зачем нам выделять бюджет в этом квартале». Постройте питч по методике ${params.methodology}.`;
    }
    return `Клиент (${personaObj.label}): «Добрый день. Коллеги скинули ваш контакт по ${prodLabel}, но честно говоря, я пока не вижу, чем вы лучше наших текущих таблиц и подрядчиков. В чём конкретно наша выгода?»`;
  }

  if (params.interviewFormat === "case_study") {
    return `Практический кейс (${params.specialization}):\nПосле крупного релиза конверсия ключевого сценария упала на 14%, а p95 времени ответа API вырос с 240 мс до 1.8 с. У вас есть 1 час до разбора с руководством. Опишите пошаговый план диагностики, гипотезы и план стабилизации.`;
  }
  if (params.interviewFormat === "free_answer") {
    return `Открытый вопрос (${params.specialization}):\nРасскажите о самом сложном архитектурном или продуктовом компромиссе за последний год. Какие альтернативы вы рассматривали, какие метрики изменились и что бы сделали иначе сегодня?`;
  }
  return `Интервьюер (${params.specialization}):\nПривет! Спасибо, что подключились. Начнём с практической задачи из нашего стека: как бы вы спроектировали отказоустойчивую систему кэширования и обновления данных на главной странице с 50 000 RPS, чтобы данные устаревали не более чем на 30 секунд?`;
}

function buildPreviewEvaluation(
  answer: string,
  track: "sales" | "interview",
  methodologyCode: MethodologyCode
): TurnEvaluation {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasDigits = /\d/.test(answer);
  const baseScore = Math.min(92, Math.max(54, 58 + Math.min(22, Math.round(wordCount / 2)) + (hasDigits ? 9 : 0)));

  if (track === "sales") {
    const meth = METHODOLOGY_MAP[methodologyCode];
    const stepChecks = meth.steps.map((step, idx) => {
      const status: "done" | "partial" | "missed" =
        idx === 0 ? "done" : idx === meth.steps.length - 1 && wordCount < 25 ? "missed" : hasDigits ? "done" : "partial";
      return {
        step: `${step.name} (${step.ruName})`,
        status,
        comment:
          status === "done"
            ? `Этап раскрыт: ${step.checkHint}`
            : status === "partial"
              ? `Этап обозначен, но не хватает конкретной цифры или привязки к боли ЛПР.`
              : `Этап пропущен — добавьте явный переход и конкретный следующий шаг.`,
      };
    });

    return {
      score: baseScore,
      providerLabel: "Preview UI · Шаг 2",
      criteria: [
        {
          name: `Соблюдение методики ${methodologyCode}`,
          score: Math.round((baseScore / 100) * 30),
          maxScore: 30,
          comment: "Логика этапов прослеживается; усильте связку между болью клиента и финальным шагом.",
        },
        {
          name: "Убедительность и конкретика",
          score: hasDigits ? 22 : 16,
          maxScore: 25,
          comment: hasDigits
            ? "Использованы измеримые показатели — это повышает доверие скептичного ЛПР."
            : "Добавьте цифры: экономию часов, % роста конверсии или срок окупаемости.",
        },
        {
          name: "Работа с характером клиента",
          score: Math.round((baseScore / 100) * 25),
          maxScore: 25,
          comment: "Тон уверенный и спокойный; не переходите в защиту цены, фиксируйте ценность.",
        },
        {
          name: "Структура и CTA",
          score: Math.round((baseScore / 100) * 20),
          maxScore: 20,
          comment: "Завершайте реплику одним закрытым вопросом или конкретным безопасным пилотом.",
        },
      ],
      methodologyCheck: stepChecks,
      strengths: [
        "Удержан фокус на бизнес-задаче клиента без лишнего перечисления функций",
        "Конструктивный тон ответа, подходящий для переговоров с ЛПР",
      ],
      weaknesses: [
        hasDigits ? "Финальный CTA можно сделать более конкретным по дате/формату" : "Не хватает измеримых цифр и расчёта потерь клиента",
        `Последний шаг формулы ${methodologyCode} требует более чёткого закрытия`,
      ],
      recommendations: [
        `Проговаривайте вслух все ${meth.steps.length} опоры ${methodologyCode}: ${meth.formula}`,
        "Закрывайте каждый ход предложением безопасного следующего шага (пилот / аудит на 15 мин)",
      ],
      improvedAnswer: meth.examples[0]?.strong ?? answer,
    };
  }

  return {
    score: baseScore,
    providerLabel: "Preview UI · Шаг 2",
    criteria: [
      {
        name: "Профессиональная точность",
        score: Math.round((baseScore / 100) * 35),
        maxScore: 35,
        comment: "Ключевая механика объяснена корректно; стоит явно проговорить граничные случаи.",
      },
      {
        name: "Глубина и компромиссы",
        score: Math.round((baseScore / 100) * 25),
        maxScore: 25,
        comment: "Добавьте сравнение альтернативных подходов (latency vs consistency / стоимость поддержки).",
      },
      {
        name: "Структурность ответа",
        score: Math.round((baseScore / 100) * 20),
        maxScore: 20,
        comment: "Хорошее деление на шаги; резюмируйте главный вывод в первой фразе.",
      },
      {
        name: "Соответствие грейду",
        score: Math.round((baseScore / 100) * 20),
        maxScore: 20,
        comment: "Уровень рассуждений соответствует заявленному грейду с потенциалом усиления в метриках.",
      },
    ],
    strengths: ["Ясная логика рассуждения и фокус на причине проблемы", "Реалистичный подход к диагностике"],
    weaknesses: [
      "Не упомянуты наблюдаемость (метрики/алерты) и план отката при деградации",
      "Можно точнее обозначить компромиссы выбранного решения",
    ],
    recommendations: [
      "Начинайте ответ с верхнеуровневой схемы (30 секунд), затем углубляйтесь в узкие места",
      "Называйте конкретные метрики успеха и риски отказа каждого компонента",
    ],
    improvedAnswer:
      "1) Начинаю с изоляции симптома: проверяю распределённые трейсы, медленные SQL-запросы и процент cache hit.\n2) Для 50k RPS ввожу двухуровневое кэширование (CDN/edge stale-while-revalidate 30s + Redis с защитой от cache stampede через singleflight/lock).\n3) Настраиваю мониторинг p95/p99 latency и error budget с автоматическим circuit breaker при росте ошибок БД.",
  };
}

export function SessionWorkspace({ sessionId }: { sessionId: string }) {
  const searchParams = useSearchParams();

  const track = (searchParams.get("track") === "interview" ? "interview" : "sales") as "sales" | "interview";
  const rawMethod = searchParams.get("methodology") as MethodologyCode | null;
  const methodology: MethodologyCode = rawMethod && rawMethod in METHODOLOGY_MAP ? rawMethod : "PAS";
  const salesFormat = (searchParams.get("format") as SalesFormat) || "client_sim";
  const interviewFormat = (searchParams.get("format") as InterviewFormat) || "interview_sim";
  const persona = (searchParams.get("persona") as ClientPersona) || "skeptical";
  const industry = searchParams.get("industry") || "B2B SaaS / IT-продукты";
  const product = searchParams.get("product") || undefined;
  const specialization = searchParams.get("specialization") || "Senior Frontend Engineer (React / Next.js)";
  const difficulty = searchParams.get("difficulty") || "adaptive";
  const isExam = searchParams.get("exam") === "1";
  const examMinutes = Number(searchParams.get("examMin") || 12);

  const totalTurns =
    track === "sales"
      ? (SALES_FORMATS.find((f) => f.id === salesFormat)?.turns ?? 4)
      : (INTERVIEW_FORMATS.find((f) => f.id === interviewFormat)?.turns ?? 5);

  const initialPrompt = useMemo(
    () =>
      buildInitialPrompt({
        track,
        methodology,
        salesFormat,
        persona,
        industry,
        product,
        interviewFormat,
        specialization,
      }),
    [track, methodology, salesFormat, persona, industry, product, interviewFormat, specialization]
  );

  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "m-init", role: "assistant", content: initialPrompt, turn: 1 },
  ]);
  const [turn, setTurn] = useState(1);
  const [draft, setDraft] = useState("");
  const [draftUsedVoice, setDraftUsedVoice] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState<TurnEvaluation | null>(null);
  const [scoresHistory, setScoresHistory] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<string | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const activeMethodology = METHODOLOGY_MAP[methodology];
  const activePersona = CLIENT_PERSONAS.find((p) => p.id === persona) ?? CLIENT_PERSONAS[0];
  const formatLabel =
    track === "sales"
      ? SALES_FORMATS.find((f) => f.id === salesFormat)?.label ?? "Симуляция"
      : INTERVIEW_FORMATS.find((f) => f.id === interviewFormat)?.label ?? "Симуляция";

  const handleFinish = useCallback(() => {
    setFinished(true);
  }, []);

  const submitAnswer = (text: string, inputMode: "text" | "voice") => {
    const clean = text.trim();
    if (!clean || finished) return;

    const evalResult = buildPreviewEvaluation(clean, track, methodology);
    setLastEvaluation(evalResult);
    setScoresHistory((prev) => [...prev, evalResult.score]);
    setHintVisible(false);

    const nextTurn = turn + 1;
    const followUp =
      track === "sales"
        ? `Клиент (${activePersona.label}): «Понятно, но давайте предметно: допустим, мы согласимся на тест. Какие ресурсы понадобятся от нашей команды и как вы гарантируете, что мы не потеряем данные при переходе?»`
        : `Интервьюер: «Хороший тезис. Уточню глубже: что произойдёт в вашей схеме, если внешний сервис начнёт отвечать с задержкой 5 секунд и кэш одновременно протухнет у 10 000 пользователей?»`;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content: clean, inputMode, turn },
      ...(nextTurn <= totalTurns
        ? [{ id: `a-${Date.now() + 1}`, role: "assistant" as const, content: followUp, turn: nextTurn }]
        : []),
    ]);

    setDraft("");
    setDraftUsedVoice(false);

    if (nextTurn > totalTurns) {
      setFinished(true);
    } else {
      setTurn(nextTurn);
    }
  };

  const handleQuizSubmit = () => {
    if (!quizSelected) return;
    const currentQ = PREVIEW_QUIZ_QUESTIONS[quizIndex % PREVIEW_QUIZ_QUESTIONS.length];
    const correct = quizSelected === currentQ.correctOptionId;
    setQuizSubmitted(true);
    const qScore = correct ? 100 : 35;
    setScoresHistory((prev) => [...prev, qScore]);
    setLastEvaluation({
      score: qScore,
      providerLabel: "Тест · Автопроверка",
      criteria: [
        {
          name: "Точность выбора",
          score: correct ? 100 : 35,
          maxScore: 100,
          comment: correct
            ? "Выбран верный вариант без попадания в типовые ловушки."
            : "Выбран ошибочный вариант — разберите пояснения под вариантами слева.",
        },
      ],
      strengths: correct ? ["Точное понимание механики платформы"] : ["Зафиксирован пробел для повторения"],
      weaknesses: correct ? ["Продолжайте закреплять граничные случаи"] : ["Стоит повторить тему в базе знаний"],
      recommendations: ["Зафиксируйте ключевой принцип и переходите к следующему вопросу."],
      improvedAnswer:
        currentQ.options.find((o) => o.id === currentQ.correctOptionId)?.explanation ??
        "Верный вариант выделен зелёным.",
    });
  };

  const handleQuizNext = () => {
    if (turn >= totalTurns) {
      setFinished(true);
      return;
    }
    setTurn((prev) => prev + 1);
    setQuizIndex((prev) => prev + 1);
    setQuizSelected(null);
    setQuizSubmitted(false);
  };

  const avgScore =
    scoresHistory.length > 0
      ? Math.round(scoresHistory.reduce((acc, s) => acc + s, 0) / scoresHistory.length)
      : lastEvaluation?.score ?? 78;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-4"
    >
      {/* Top Session Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href={track === "sales" ? "/sales" : "/interviews"}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Настройки
            </Button>
          </Link>
          <span className="h-4 w-px bg-[var(--border-hairline)]" />
          <Badge tone="accent" mono>
            {track === "sales" ? methodology : formatLabel}
          </Badge>
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            {track === "sales" ? `${formatLabel} · ${industry}` : specialization}
          </span>
          <Badge tone="outline" mono>
            Шаг {Math.min(turn, totalTurns)}/{totalTurns}
          </Badge>
          <Badge tone="neutral" mono>
            {difficulty}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          {isExam && <ExamTimer initialSeconds={examMinutes * 60} paused={finished} onExpire={handleFinish} />}
          {!finished ? (
            <Button variant="outline" size="sm" onClick={handleFinish}>
              <Flag className="h-3.5 w-3.5" />
              Завершить с итогами
            </Button>
          ) : (
            <Badge tone="high">Сессия завершена</Badge>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left + Center Interactive Zone */}
        <div className="space-y-4 lg:col-span-7">
          {/* Context & Methodology Checklist Bar */}
          <Card subtle className="p-4">
            {track === "sales" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Карточка клиента: {activePersona.label}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)]">{activePersona.traits}</p>
                  </div>
                  <Badge tone="neutral" mono>
                    ID: {sessionId}
                  </Badge>
                </div>

                {!isExam && (
                  <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                    {activeMethodology.steps.map((step, idx) => {
                      const check = lastEvaluation?.methodologyCheck?.[idx];
                      const done = check?.status === "done";
                      return (
                        <span
                          key={step.key}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]",
                            done
                              ? "border-[var(--score-high)] bg-[var(--score-high-soft)] text-[var(--score-high)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                          )}
                        >
                          {done ? <CheckCircle2 className="h-3 w-3" /> : <Circle className="h-3 w-3 opacity-50" />}
                          <span className="font-mono font-semibold">{step.name}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Роль интервью: {specialization}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Формат: {formatLabel}. AI удерживает контекст всех предыдущих ответов и проверяет глубину аргументов.
                  </p>
                </div>
                <Badge tone="neutral" mono>
                  {difficulty}
                </Badge>
              </div>
            )}
          </Card>

          {/* Finished Summary Banner OR Interactive Format Body */}
          {finished ? (
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
                <div>
                  <Badge tone="high">Итоговый отчёт {isExam ? "экзамена" : "тренировки"}</Badge>
                  <h2 className="mt-2 text-xl font-bold text-[var(--text-primary)]">
                    Сессия завершена — итоговая оценка {avgScore}/100
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Пройдено шагов: {Math.max(1, scoresHistory.length)} из {totalTurns}.{" "}
                    {track === "interview"
                      ? avgScore >= 80
                        ? "Вердикт интервьюера: Strong Hire."
                        : avgScore >= 65
                          ? "Вердикт интервьюера: Lean Hire (есть точечные пробелы)."
                          : "Вердикт интервьюера: Требуется дополнительная подготовка."
                      : `Соблюдение методики ${methodology} зафиксировано в истории прогресса.`}
                  </p>
                </div>
                <ScoreRing score={avgScore} size={82} strokeWidth={6} />
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href={track === "sales" ? "/sales" : "/interviews"}>
                  <Button variant="primary" size="md">
                    <RotateCcw className="h-4 w-4" />
                    Новая тренировка
                  </Button>
                </Link>
                <Link href="/mistakes">
                  <Button variant="secondary" size="md">
                    Перейти к ошибкам
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="ghost" size="md">
                    На дашборд
                  </Button>
                </Link>
              </div>
            </Card>
          ) : track === "interview" && interviewFormat === "quiz" ? (
            <QuizView
              question={PREVIEW_QUIZ_QUESTIONS[quizIndex % PREVIEW_QUIZ_QUESTIONS.length]}
              selectedId={quizSelected}
              submitted={quizSubmitted}
              isExam={isExam}
              onSelect={setQuizSelected}
              onSubmit={handleQuizSubmit}
              onNext={handleQuizNext}
            />
          ) : track === "interview" && interviewFormat === "bug_fix" ? (
            <BugFixEditor task={PREVIEW_BUGFIX_TASK} onSubmit={submitAnswer} />
          ) : (
            <>
              {/* Dialogue Feed */}
              <Card>
                <CardHeader className="border-b border-[var(--border-hairline)] py-3.5">
                  <CardTitle className="text-sm">Ход тренировки</CardTitle>
                  <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                    Контекст диалога сохраняется
                  </span>
                </CardHeader>
                <CardContent className="p-4 space-y-3.5 max-h-[430px] overflow-y-auto">
                  {messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex gap-3 rounded-xl border p-3.5",
                          isUser
                            ? "border-[var(--accent-border)] bg-[var(--accent-soft)]/50 ml-4 sm:ml-10"
                            : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 mr-2 sm:mr-6"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs",
                            isUser
                              ? "border-[var(--accent-border)] bg-[var(--bg-surface)] text-[var(--accent)]"
                              : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                          )}
                        >
                          {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-secondary)]">
                            <span>
                              {isUser
                                ? "Ваш ответ"
                                : track === "sales"
                                  ? `AI-клиент (${activePersona.label})`
                                  : "AI-интервьюер"}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--text-tertiary)]">
                              Шаг {msg.turn}
                            </span>
                            {msg.inputMode === "voice" && (
                              <Badge tone="neutral">
                                <Mic className="h-2.5 w-2.5" />
                                Голос
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                            {msg.content}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Hint Box */}
              {hintVisible && !isExam && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3.5 text-xs text-[var(--text-primary)]">
                  <div className="font-semibold text-[var(--accent)] mb-1">
                    Подсказка ({track === "sales" ? methodology : "структура ответа"})
                  </div>
                  {track === "sales"
                    ? `Сначала коротко подтвердите боль клиента, затем оцифруйте потери бездействия и завершите конкретным безопасным шагом по формуле ${activeMethodology.formula}.`
                    : "Начните с 1-фразового резюме решения, затем перечислите 2–3 узких места, компромиссы и метрики проверки."}
                </div>
              )}

              {/* Answer Composer */}
              <Card className="p-4 space-y-3">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      e.preventDefault();
                      submitAnswer(draft, draftUsedVoice ? "voice" : "text");
                    }
                  }}
                  placeholder={
                    track === "sales"
                      ? `Сформулируйте ответ по методике ${methodology}... (Ctrl+Enter для отправки)`
                      : "Введите развёрнутый ответ или надиктуйте голосом... (Ctrl+Enter для отправки)"
                  }
                  className="min-h-[112px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <VoiceButton
                      onTranscript={(text) => {
                        setDraftUsedVoice(true);
                        setDraft((prev) => (prev ? `${prev} ${text}` : text));
                      }}
                    />
                    {!isExam && (
                      <Button variant="ghost" size="sm" onClick={() => setHintVisible((prev) => !prev)}>
                        <Lightbulb className="h-3.5 w-3.5" />
                        {hintVisible ? "Скрыть подсказку" : "Подсказка"}
                      </Button>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    size="md"
                    disabled={!draft.trim()}
                    onClick={() => submitAnswer(draft, draftUsedVoice ? "voice" : "text")}
                  >
                    Отправить ответ
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            </>
          )}
        </div>

        {/* Right Analytical Evaluation Zone */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <EvaluationPanel
            evaluation={lastEvaluation}
            isExamLocked={isExam && !finished}
            methodologyCode={track === "sales" ? methodology : undefined}
          />
        </div>
      </div>
    </motion.div>
  );
}
