"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Play, Pencil, Trash2, Copy, TrendingUp, Briefcase, FilePlus2 } from "lucide-react";
import {
  METHODOLOGIES,
  CLIENT_PERSONAS,
  SALES_FORMATS,
  type MethodologyCode,
  type ClientPersona,
  type SalesFormat,
} from "@/data/methodologies";
import { INTERVIEW_FORMATS, type InterviewFormat } from "@/data/interview-domains";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Input, Textarea, Select, FieldLabel } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";

export interface ScenarioItem {
  id: string;
  track: "sales" | "interview";
  title: string;
  description: string;
  // Sales fields
  product?: string;
  targetAudience?: string;
  painPoints?: string;
  methodology?: MethodologyCode;
  persona?: ClientPersona;
  salesFormat?: SalesFormat;
  // Interview fields
  role?: string;
  stack?: string;
  interviewFormat?: InterviewFormat;
  createdAt: string;
}

const INITIAL_SCENARIOS: ScenarioItem[] = [
  {
    id: "sc-1",
    track: "sales",
    title: "B2B-внедрение сквозной аналитики для e-commerce",
    description: "Переговоры с коммерческим директором интернет-магазина с оборотом 80 млн ₽/мес.",
    product: "Платформа сквозной аналитики и атрибуции RevenuePulse",
    targetAudience: "Коммерческие директора и CMO e-commerce (от 30 млн ₽/мес)",
    painPoints: "До 28% рекламного бюджета сливается на нерентабельные каналы, отчёты сводятся вручную в Excel 2 дня.",
    methodology: "PAS",
    persona: "skeptical",
    salesFormat: "client_sim",
    createdAt: "12 дек",
  },
  {
    id: "sc-2",
    track: "sales",
    title: "Продающий оффер для корпоративного EdTech",
    description: "Холодное КП и отработка сомнений HRD по бюджету на обучение тимлидов.",
    product: "8-недельная программа развития Engineering Managers",
    targetAudience: "HRD и CTO IT-компаний от 100 сотрудников",
    painPoints: "Выгорание новых тимлидов, текучесть senior-разработчиков из-за слабого менеджмента.",
    methodology: "PASTOR",
    persona: "hesitant",
    salesFormat: "copywriting",
    createdAt: "10 дек",
  },
  {
    id: "sc-3",
    track: "interview",
    title: "Техническое интервью · Staff Frontend в финтех",
    description: "Глубокая проверка производительности, кэширования Next.js и поиска race conditions.",
    role: "Senior / Staff Frontend Engineer",
    stack: "React 19, Next.js App Router, TypeScript, Core Web Vitals, Security",
    interviewFormat: "interview_sim",
    createdAt: "09 дек",
  },
];

export function ScenariosView() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<ScenarioItem[]>(INITIAL_SCENARIOS);
  const [filter, setFilter] = useState<"all" | "sales" | "interview">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form state
  const [track, setTrack] = useState<"sales" | "interview">("sales");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [product, setProduct] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [painPoints, setPainPoints] = useState("");
  const [methodology, setMethodology] = useState<MethodologyCode>("PAS");
  const [persona, setPersona] = useState<ClientPersona>("skeptical");
  const [salesFormat, setSalesFormat] = useState<SalesFormat>("client_sim");
  const [role, setRole] = useState("");
  const [stack, setStack] = useState("");
  const [interviewFormat, setInterviewFormat] = useState<InterviewFormat>("interview_sim");

  const openCreate = () => {
    setEditingId(null);
    setTrack("sales");
    setTitle("");
    setDescription("");
    setProduct("");
    setTargetAudience("");
    setPainPoints("");
    setMethodology("PAS");
    setPersona("skeptical");
    setSalesFormat("client_sim");
    setRole("");
    setStack("");
    setInterviewFormat("interview_sim");
    setModalOpen(true);
  };

  const openEdit = (item: ScenarioItem) => {
    setEditingId(item.id);
    setTrack(item.track);
    setTitle(item.title);
    setDescription(item.description);
    setProduct(item.product ?? "");
    setTargetAudience(item.targetAudience ?? "");
    setPainPoints(item.painPoints ?? "");
    setMethodology(item.methodology ?? "PAS");
    setPersona(item.persona ?? "skeptical");
    setSalesFormat(item.salesFormat ?? "client_sim");
    setRole(item.role ?? "");
    setStack(item.stack ?? "");
    setInterviewFormat(item.interviewFormat ?? "interview_sim");
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const payload: ScenarioItem = {
      id: editingId ?? `sc-${Date.now()}`,
      track,
      title: title.trim(),
      description: description.trim() || "Пользовательский сценарий тренировки",
      ...(track === "sales"
        ? {
            product: product.trim(),
            targetAudience: targetAudience.trim(),
            painPoints: painPoints.trim(),
            methodology,
            persona,
            salesFormat,
          }
        : {
            role: role.trim(),
            stack: stack.trim(),
            interviewFormat,
          }),
      createdAt: "Сегодня",
    };

    if (editingId) {
      setScenarios((prev) => prev.map((s) => (s.id === editingId ? payload : s)));
    } else {
      setScenarios((prev) => [payload, ...prev]);
    }
    setModalOpen(false);
  };

  const handleDuplicate = (item: ScenarioItem) => {
    setScenarios((prev) => [
      { ...item, id: `sc-${Date.now()}`, title: `${item.title} (копия)`, createdAt: "Сегодня" },
      ...prev,
    ]);
  };

  const handleDelete = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const handleLaunch = (item: ScenarioItem) => {
    if (item.track === "sales") {
      const params = new URLSearchParams({
        track: "sales",
        methodology: item.methodology ?? "PAS",
        format: item.salesFormat ?? "client_sim",
        persona: item.persona ?? "skeptical",
        industry: item.targetAudience || "Свой сценарий",
        product: item.product || item.title,
      });
      router.push(`/session/${item.id}?${params.toString()}`);
    } else {
      const params = new URLSearchParams({
        track: "interview",
        format: item.interviewFormat ?? "interview_sim",
        specialization: item.role || item.title,
      });
      router.push(`/session/${item.id}?${params.toString()}`);
    }
  };

  const visible = scenarios.filter((s) => (filter === "all" ? true : s.track === filter));

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Конструктор тренировок"
        title="Мои сценарии"
        description="Описывайте собственные продукты, услуги, целевую аудиторию или контекст реальных собеседований и запускайте по ним AI-тренировки в один клик."
        actions={
          <Button variant="primary" size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Создать сценарий
          </Button>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Все", count: scenarios.length },
            { value: "sales", label: "Продажи", count: scenarios.filter((s) => s.track === "sales").length },
            { value: "interview", label: "Собеседования", count: scenarios.filter((s) => s.track === "interview").length },
          ]}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title="Нет сценариев в этом разделе"
          description="Создайте свой первый сценарий с описанием продукта, целевой аудитории или роли на собеседовании."
          action={
            <Button variant="primary" size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              Создать сценарий
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <div>
                <CardHeader>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={item.track === "sales" ? "accent" : "neutral"}>
                        {item.track === "sales" ? (
                          <TrendingUp className="h-3 w-3" />
                        ) : (
                          <Briefcase className="h-3 w-3" />
                        )}
                        {item.track === "sales" ? "Продажи и маркетинг" : "Собеседование"}
                      </Badge>
                      {item.methodology && (
                        <Badge tone="outline" mono>
                          {item.methodology}
                        </Badge>
                      )}
                      {item.persona && (
                        <Badge tone="neutral">
                          {CLIENT_PERSONAS.find((p) => p.id === item.persona)?.label}
                        </Badge>
                      )}
                      {item.interviewFormat && (
                        <Badge tone="outline">
                          {INTERVIEW_FORMATS.find((f) => f.id === item.interviewFormat)?.label}
                        </Badge>
                      )}
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2 text-xs">
                  {item.track === "sales" ? (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 space-y-1.5">
                      {item.product && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Продукт: </span>
                          <span className="text-[var(--text-primary)] font-medium">{item.product}</span>
                        </div>
                      )}
                      {item.targetAudience && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">ЦА: </span>
                          <span className="text-[var(--text-primary)]">{item.targetAudience}</span>
                        </div>
                      )}
                      {item.painPoints && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Боли / УТП: </span>
                          <span className="text-[var(--text-secondary)]">{item.painPoints}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 space-y-1.5">
                      {item.role && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Роль: </span>
                          <span className="text-[var(--text-primary)] font-medium">{item.role}</span>
                        </div>
                      )}
                      {item.stack && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Стек / фокус: </span>
                          <span className="text-[var(--text-secondary)]">{item.stack}</span>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(item)} title="Редактировать">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDuplicate(item)} title="Дублировать">
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} title="Удалить">
                    <Trash2 className="h-3.5 w-3.5 text-[var(--score-low)]" />
                  </Button>
                </div>

                <Button variant="primary" size="sm" onClick={() => handleLaunch(item)}>
                  <Play className="h-3.5 w-3.5" />
                  Запустить
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Scenario Builder Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Редактировать сценарий" : "Новый тренировочный сценарий"}
        description="Сценарий сохраняется в вашей библиотеке и доступен для быстрого запуска."
        className="max-w-xl"
      >
        <div className="space-y-4">
          <Tabs
            value={track}
            onChange={setTrack}
            options={[
              { value: "sales", label: "Продажи и маркетинг" },
              { value: "interview", label: "Собеседование" },
            ]}
          />

          <div>
            <FieldLabel htmlFor="sc-title">Название сценария</FieldLabel>
            <Input
              id="sc-title"
              placeholder={
                track === "sales"
                  ? "Например: Продажа подписки B2B CRM скептичному РОПу"
                  : "Например: Системное интервью Senior Backend"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <FieldLabel htmlFor="sc-desc">Краткий контекст</FieldLabel>
            <Textarea
              id="sc-desc"
              placeholder="Опишите вводные условия, стадию сделки или особенности компании..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[72px]"
            />
          </div>

          {track === "sales" ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="sc-product">Продукт / услуга</FieldLabel>
                  <Input
                    id="sc-product"
                    placeholder="Название и суть продукта"
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="sc-aud">Целевая аудитория</FieldLabel>
                  <Input
                    id="sc-aud"
                    placeholder="Кто принимает решение (ЛПР)"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="sc-pain">Боли клиента, УТП и ограничения</FieldLabel>
                <Textarea
                  id="sc-pain"
                  placeholder="Какие боли закрывает продукт, средний чек, главные возражения..."
                  value={painPoints}
                  onChange={(e) => setPainPoints(e.target.value)}
                  className="min-h-[72px]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="sc-meth">Методика</FieldLabel>
                  <Select
                    id="sc-meth"
                    value={methodology}
                    onChange={(e) => setMethodology(e.target.value as MethodologyCode)}
                  >
                    {METHODOLOGIES.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.code}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="sc-pers">Характер клиента</FieldLabel>
                  <Select
                    id="sc-pers"
                    value={persona}
                    onChange={(e) => setPersona(e.target.value as ClientPersona)}
                  >
                    {CLIENT_PERSONAS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="sc-sfmt">Формат</FieldLabel>
                  <Select
                    id="sc-sfmt"
                    value={salesFormat}
                    onChange={(e) => setSalesFormat(e.target.value as SalesFormat)}
                  >
                    {SALES_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="sc-role">Целевая роль</FieldLabel>
                  <Input
                    id="sc-role"
                    placeholder="Например: Senior Product Analyst"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="sc-ifmt">Формат интервью</FieldLabel>
                  <Select
                    id="sc-ifmt"
                    value={interviewFormat}
                    onChange={(e) => setInterviewFormat(e.target.value as InterviewFormat)}
                  >
                    {INTERVIEW_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="sc-stack">Ключевые навыки, стек и требования</FieldLabel>
                <Textarea
                  id="sc-stack"
                  placeholder="SQL, когортный анализ, A/B-тесты, юнит-экономика..."
                  value={stack}
                  onChange={(e) => setStack(e.target.value)}
                  className="min-h-[72px]"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--border-hairline)] pt-4">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(false)}>
              Отмена
            </Button>
            <Button variant="primary" size="sm" disabled={!title.trim()} onClick={handleSave}>
              {editingId ? "Сохранить изменения" : "Создать сценарий"}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
