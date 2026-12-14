import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { METHODOLOGIES } from "@/data/methodologies";
import { INTERVIEW_KNOWLEDGE_ARTICLES } from "@/data/knowledge-articles";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default async function KnowledgeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const methodology = METHODOLOGIES.find((m) => m.slug === slug);
  if (methodology) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow={`Методика продаж · ${methodology.code}`}
          title={methodology.name}
          description={methodology.shortDescription}
          actions={
            <>
              <Link href="/knowledge">
                <Button variant="secondary" size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Все методики
                </Button>
              </Link>
              <Link href={`/sales?methodology=${methodology.code}`}>
                <Button variant="primary" size="sm">
                  Отработать {methodology.code}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </>
          }
        />

        {/* Formula Banner */}
        <Card subtle className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              Структура формулы
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">{methodology.formula}</div>
          </div>
          <Badge tone="accent">{methodology.categoryLabel}</Badge>
        </Card>

        {/* Steps Breakdown */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Разбор этапов ({methodology.steps.length})</CardTitle>
              <CardDescription>Именно эти опоры проверяет AI при оценке вашего ответа по {methodology.code}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {methodology.steps.map((step, idx) => (
              <div
                key={step.key}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-4 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent)]">
                    {idx + 1}
                  </span>
                  <span className="font-mono text-sm font-bold text-[var(--text-primary)]">{step.name}</span>
                  <span className="text-xs text-[var(--text-secondary)]">— {step.ruName}</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{step.description}</p>
                <div className="pt-1 text-[11px] text-[var(--text-tertiary)]">
                  <span className="font-medium text-[var(--text-primary)]">Критерий AI:</span> {step.checkHint}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* When to use & Common Mistakes */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="h-4 w-4 text-[var(--score-high)]" />
                Когда лучше всего применять
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                {methodology.whenToUse.map((u) => (
                  <li key={u} className="leading-relaxed">
                    • {u}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <AlertTriangle className="h-4 w-4 text-[var(--score-mid)]" />
                Частые ошибки
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                {methodology.commonMistakes.map((m) => (
                  <li key={m} className="leading-relaxed">
                    • {m}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Before -> After Examples */}
        {methodology.examples.map((ex, idx) => (
          <Card key={idx}>
            <CardHeader>
              <div>
                <CardTitle>Практический пример: {ex.industry}</CardTitle>
                <CardDescription>{ex.context}</CardDescription>
              </div>
              <Badge tone="neutral">До → После</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-low-soft)]/60 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-low)]">
                    <XCircle className="h-4 w-4" />
                    Слабый вариант (без структуры)
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">{ex.weak}</p>
                </div>

                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-high-soft)]/70 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-high)]">
                    <CheckCircle2 className="h-4 w-4" />
                    Сильный вариант по {methodology.code}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">{ex.strong}</p>
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--text-primary)]">Почему это работает:</span> {ex.whyItWorks}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const article = INTERVIEW_KNOWLEDGE_ARTICLES.find((a) => a.slug === slug);
  if (!article) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`Гайд по собеседованиям · ${article.badge}`}
        title={article.title}
        description={article.summary}
        actions={
          <>
            <Link href="/knowledge">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                База знаний
              </Button>
            </Link>
            <Link href={article.practiceHref}>
              <Button variant="primary" size="sm">
                {article.practiceLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      <Card subtle className="p-5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] mb-2">
          Ключевые принципы
        </div>
        <ul className="space-y-2 text-xs text-[var(--text-primary)]">
          {article.keyTakeaways.map((point) => (
            <li key={point} className="flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--score-high)] mt-0.5" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </Card>

      <div className="space-y-4">
        {article.sections.map((section) => (
          <Card key={section.heading}>
            <CardHeader>
              <CardTitle>{section.heading}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{section.body}</p>
              {section.bullets && (
                <ul className="space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 p-3.5 text-xs text-[var(--text-primary)]">
                  {section.bullets.map((b) => (
                    <li key={b} className="leading-relaxed">
                      • {b}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Разбор ответа: Плохо → Хорошо</CardTitle>
            <CardDescription>{article.beforeAfter.context}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-low-soft)]/60 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-low)]">
                <XCircle className="h-4 w-4" />
                Слабый ответ
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">{article.beforeAfter.weak}</p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--score-high-soft)]/70 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--score-high)]">
                <CheckCircle2 className="h-4 w-4" />
                Сильный ответ
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">{article.beforeAfter.strong}</p>
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">Разбор:</span> {article.beforeAfter.explanation}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
