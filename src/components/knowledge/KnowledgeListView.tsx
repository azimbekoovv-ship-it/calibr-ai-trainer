"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ArrowRight, BookOpen, Clock, TrendingUp, Briefcase } from "lucide-react";
import { METHODOLOGIES } from "@/data/methodologies";
import { INTERVIEW_KNOWLEDGE_ARTICLES } from "@/data/knowledge-articles";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";

export function KnowledgeListView() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("methodology") ?? "";

  const [tab, setTab] = useState<"all" | "sales" | "interview">("all");
  const [query, setQuery] = useState(initialQuery);
  const [salesCategory, setSalesCategory] = useState<string>("all");

  const normalized = query.trim().toLowerCase();

  const filteredMethodologies = useMemo(() => {
    if (tab === "interview") return [];
    return METHODOLOGIES.filter((m) => {
      if (salesCategory !== "all" && m.category !== salesCategory) return false;
      if (!normalized) return true;
      return (
        m.code.toLowerCase().includes(normalized) ||
        m.name.toLowerCase().includes(normalized) ||
        m.formula.toLowerCase().includes(normalized) ||
        m.shortDescription.toLowerCase().includes(normalized)
      );
    });
  }, [tab, salesCategory, normalized]);

  const filteredArticles = useMemo(() => {
    if (tab === "sales") return [];
    return INTERVIEW_KNOWLEDGE_ARTICLES.filter((a) => {
      if (!normalized) return true;
      return (
        a.title.toLowerCase().includes(normalized) ||
        a.summary.toLowerCase().includes(normalized) ||
        a.badge.toLowerCase().includes(normalized)
      );
    });
  }, [tab, normalized]);

  const totalShown = filteredMethodologies.length + filteredArticles.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
    >
      <PageHeader
        eyebrow="Справочник и практика"
        title="База знаний CALIBR"
        description="Все 12 методик продаж и маркетинга с разбором этапов и примерами «Плохо → Хорошо», а также прикладные гайды по прохождению собеседований."
        actions={
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "all", label: "Все материалы", count: METHODOLOGIES.length + INTERVIEW_KNOWLEDGE_ARTICLES.length },
              { value: "sales", label: "12 методик продаж", count: METHODOLOGIES.length },
              { value: "interview", label: "Гайды интервью", count: INTERVIEW_KNOWLEDGE_ARTICLES.length },
            ]}
          />
        }
      />

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск методики (PAS, PASTOR, STAR...) или темы интервью..."
            className="pl-9"
          />
        </div>

        {tab !== "interview" && (
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "Все категории" },
              { id: "copywriting", label: "Копирайтинг" },
              { id: "negotiation", label: "Переговоры" },
              { id: "pitch", label: "Питч" },
              { id: "storytelling", label: "Сторителлинг" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSalesCategory(cat.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  salesCategory === cat.id
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {totalShown === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Ничего не найдено"
          description="Попробуйте изменить поисковый запрос или сбросить фильтр категории."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setQuery("");
                setSalesCategory("all");
                setTab("all");
              }}
            >
              Сбросить фильтры
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          {/* 12 Sales Methodologies */}
          {filteredMethodologies.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Методики продаж и маркетинга ({filteredMethodologies.length})
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredMethodologies.map((item) => (
                  <Card key={item.code} className="flex flex-col justify-between">
                    <div>
                      <CardHeader>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge tone="accent" mono>
                              {item.code}
                            </Badge>
                            <Badge tone="neutral">{item.categoryLabel}</Badge>
                          </div>
                          <CardTitle className="pt-1">{item.name}</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 px-3 py-2 font-mono text-[11px] text-[var(--text-primary)]">
                          {item.formula}
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{item.shortDescription}</p>
                        <div className="flex flex-wrap gap-1">
                          {item.steps.map((s) => (
                            <span
                              key={s.key}
                              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-tertiary)]"
                            >
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </CardContent>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
                      <Link
                        href={`/knowledge/${item.slug}`}
                        className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                      >
                        Теория и примеры →
                      </Link>
                      <Link href={`/sales?methodology=${item.code}`}>
                        <Button variant="secondary" size="sm">
                          Отработать
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Interview Guides */}
          {filteredArticles.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Гайды по прохождению собеседований ({filteredArticles.length})
                </h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredArticles.map((article) => (
                  <Card key={article.slug} className="flex flex-col justify-between">
                    <CardHeader>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <Badge tone="accent">{article.badge}</Badge>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]">
                            <Clock className="h-3 w-3" />
                            {article.readTimeMin} мин чтения
                          </span>
                        </div>
                        <CardTitle>{article.title}</CardTitle>
                        <CardDescription>{article.summary}</CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                        {article.keyTakeaways.slice(0, 2).map((point) => (
                          <li key={point} className="leading-snug">
                            • {point}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3">
                      <Link
                        href={`/knowledge/${article.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Читать гайд и разбор
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                      <Link href={article.practiceHref}>
                        <Button variant="secondary" size="sm">
                          К тренажёру
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </motion.div>
  );
}
