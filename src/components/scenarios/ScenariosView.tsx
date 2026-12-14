"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Play, Pencil, Trash2, Copy, TrendingUp, Briefcase, FilePlus2, Database } from "lucide-react";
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

export interface ScenarioRecord {
  id: string;
  track: "sales" | "interview";
  title: string;
  description: string;
  configJson: {
    methodology?: MethodologyCode;
    industry?: string;
    product?: string;
    targetAudience?: string;
    painPoints?: string;
    clientPersona?: ClientPersona;
    salesFormat?: SalesFormat;
    role?: string;
    stack?: string;
    interviewFormat?: InterviewFormat;
  };
  createdAt: string;
}

export function ScenariosView() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    let active = true;
    fetch("/api/scenarios")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setDbConfigured(Boolean(data.dbConfigured));
        if (Array.isArray(data.scenarios)) {
          setScenarios(data.scenarios);
        }
      })
      .catch(() => {
        if (active) setError("Не удалось загрузить список сценариев.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const openEdit = (item: ScenarioRecord) => {
    setEditingId(item.id);
    setTrack(item.track);
    setTitle(item.title);
    setDescription(item.description);
    setProduct(item.configJson.product ?? "");
    setTargetAudience(item.configJson.targetAudience ?? "");
    setPainPoints(item.configJson.painPoints ?? "");
    setMethodology((item.configJson.methodology as MethodologyCode) ?? "PAS");
    setPersona((item.configJson.clientPersona as ClientPersona) ?? "skeptical");
    setSalesFormat((item.configJson.salesFormat as SalesFormat) ?? "client_sim");
    setRole(item.configJson.role ?? "");
    setStack(item.configJson.stack ?? "");
    setInterviewFormat((item.configJson.interviewFormat as InterviewFormat) ?? "interview_sim");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError(null);

    const payload = {
      track,
      title: title.trim(),
      description: description.trim(),
      configJson:
        track === "sales"
          ? {
              product: product.trim(),
              targetAudience: targetAudience.trim(),
              painPoints: painPoints.trim(),
              methodology,
              clientPersona: persona,
              salesFormat,
            }
          : {
              role: role.trim(),
              stack: stack.trim(),
              interviewFormat,
            },
    };

    try {
      const url = editingId ? `/api/scenarios/${editingId}` : "/api/scenarios";
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось сохранить сценарий.");
        return;
      }

      if (editingId) {
        setScenarios((prev) => prev.map((s) => (s.id === editingId ? data.scenario : s)));
      } else {
        setScenarios((prev) => [data.scenario, ...prev]);
      }
      setModalOpen(false);
    } catch {
      setError("Сетевая ошибка при сохранении сценария.");
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (item: ScenarioRecord) => {
    setError(null);
    const res = await fetch("/api/scenarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        track: item.track,
        title: `${item.title} (копия)`,
        description: item.description,
        configJson: item.configJson,
      }),
    });
    const data = await res.json();
    if (res.ok && data.scenario) {
      setScenarios((prev) => [data.scenario, ...prev]);
    } else {
      setError(data.error || "Не удалось дублировать сценарий.");
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
    if (res.ok) {
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } else {
      const data = await res.json();
      setError(data.error || "Не удалось удалить сценарий.");
    }
  };

  const handleLaunch = async (item: ScenarioRecord) => {
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/training/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          item.track === "sales"
            ? {
                track: "sales",
                scenarioId: item.id,
                methodology: item.configJson.methodology ?? "PAS",
                format: item.configJson.salesFormat ?? "client_sim",
                clientPersona: item.configJson.clientPersona ?? "skeptical",
                domain: item.configJson.targetAudience || "Свой сценарий",
                difficulty: "adaptive",
              }
            : {
                track: "interview",
                scenarioId: item.id,
                format: item.configJson.interviewFormat ?? "interview_sim",
                specialization: item.configJson.role || item.title,
                difficulty: "adaptive",
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить тренировку по сценарию.");
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при запуске сценария.");
    } finally {
      setSaving(false);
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
        description="Описывайте собственные продукты, услуги, целевую аудиторию или контекст реальных собеседований. Все сценарии сохраняются в PostgreSQL и запускаются в один клик."
        actions={
          <Button variant="primary" size="md" onClick={openCreate} disabled={dbConfigured === false}>
            <Plus className="h-4 w-4" />
            Создать сценарий
          </Button>
        }
      />

      {dbConfigured === false && (
        <div className="flex items-start gap-3 rounded-xl border border-[var(--score-mid)] bg-[var(--score-mid-soft)] p-4 text-xs text-[var(--text-primary)]">
          <Database className="h-4 w-4 shrink-0 text-[var(--score-mid)] mt-0.5" />
          <div>
            <div className="font-semibold">Подключите PostgreSQL для хранения собственных сценариев</div>
            <p className="mt-0.5 text-[var(--text-secondary)]">
              Задайте <code className="font-mono">DATABASE_URL</code> в <code className="font-mono">.env.local</code>{" "}
              и выполните <code className="font-mono">npm run db:push</code>.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[var(--score-low)] bg-[var(--score-low-soft)] p-3.5 text-xs text-[var(--score-low)]">
          {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Все", count: scenarios.length },
            { value: "sales", label: "Продажи", count: scenarios.filter((s) => s.track === "sales").length },
            {
              value: "interview",
              label: "Собеседования",
              count: scenarios.filter((s) => s.track === "interview").length,
            },
          ]}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
          <div className="h-44 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title="У вас пока нет сохранённых сценариев"
          description="Создайте свой первый сценарий с описанием продукта, услуги, целевой аудитории или роли на собеседовании."
          action={
            <Button variant="primary" size="sm" onClick={openCreate} disabled={dbConfigured === false}>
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
                      {item.configJson.methodology && (
                        <Badge tone="outline" mono>
                          {item.configJson.methodology}
                        </Badge>
                      )}
                      {item.configJson.clientPersona && (
                        <Badge tone="neutral">
                          {CLIENT_PERSONAS.find((p) => p.id === item.configJson.clientPersona)?.label}
                        </Badge>
                      )}
                      {item.configJson.interviewFormat && (
                        <Badge tone="outline">
                          {INTERVIEW_FORMATS.find((f) => f.id === item.configJson.interviewFormat)?.label}
                        </Badge>
                      )}
                    </div>
                    <CardTitle>{item.title}</CardTitle>
                    {item.description && <CardDescription>{item.description}</CardDescription>}
                  </div>
                </CardHeader>

                <CardContent className="space-y-2 text-xs">
                  {item.track === "sales" ? (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 space-y-1.5">
                      {item.configJson.product && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Продукт: </span>
                          <span className="text-[var(--text-primary)] font-medium">{item.configJson.product}</span>
                        </div>
                      )}
                      {item.configJson.targetAudience && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">ЦА: </span>
                          <span className="text-[var(--text-primary)]">{item.configJson.targetAudience}</span>
                        </div>
                      )}
                      {item.configJson.painPoints && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Боли / УТП: </span>
                          <span className="text-[var(--text-secondary)]">{item.configJson.painPoints}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-3 space-y-1.5">
                      {item.configJson.role && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Роль: </span>
                          <span className="text-[var(--text-primary)] font-medium">{item.configJson.role}</span>
                        </div>
                      )}
                      {item.configJson.stack && (
                        <div>
                          <span className="text-[var(--text-tertiary)]">Стек / фокус: </span>
                          <span className="text-[var(--text-secondary)]">{item.configJson.stack}</span>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Редактировать сценарий" : "Новый тренировочный сценарий"}
        description="Сценарий сохраняется в вашей базе данных PostgreSQL и доступен для быстрого запуска."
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
            <Button variant="primary" size="sm" loading={saving} disabled={!title.trim()} onClick={handleSave}>
              {editingId ? "Сохранить изменения" : "Создать сценарий"}
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
}
