"use client";

import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils/cn";

export interface QuizOption {
  id: string;
  label: string;
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  topic: string;
  options: QuizOption[];
  correctOptionId: string;
}

export function QuizView({
  question,
  selectedId,
  submitted,
  isExam,
  onSelect,
  onSubmit,
  onNext,
}: {
  question: QuizQuestion;
  selectedId: string | null;
  submitted: boolean;
  isExam: boolean;
  onSelect: (optionId: string) => void;
  onSubmit: () => void;
  onNext: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge tone="accent">{question.topic}</Badge>
          <Badge tone="neutral" mono>
            Тест · 4 варианта
          </Badge>
        </div>
        <h3 className="text-[15px] font-semibold leading-snug text-[var(--text-primary)]">{question.question}</h3>

        <div className="mt-4 space-y-2.5">
          {question.options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = selectedId === opt.id;
            const isCorrect = opt.id === question.correctOptionId;
            const showFeedback = submitted && !isExam;

            return (
              <button
                key={opt.id}
                type="button"
                disabled={submitted}
                onClick={() => onSelect(opt.id)}
                className={cn(
                  "w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer disabled:cursor-default",
                  !showFeedback && isSelected && "border-[var(--accent)] bg-[var(--accent-soft)]",
                  !showFeedback &&
                    !isSelected &&
                    "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 hover:border-[var(--border-strong)]",
                  showFeedback && isCorrect && "border-[var(--score-high)] bg-[var(--score-high-soft)]",
                  showFeedback && isSelected && !isCorrect && "border-[var(--score-low)] bg-[var(--score-low-soft)]",
                  showFeedback && !isSelected && !isCorrect && "border-[var(--border-hairline)] opacity-75"
                )}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white dark:text-[#0d0f12]"
                        : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                    )}
                  >
                    {letter}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-primary)] leading-relaxed">
                        {opt.label}
                      </span>
                      {showFeedback && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--score-high)]" />}
                      {showFeedback && isSelected && !isCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-[var(--score-low)]" />
                      )}
                    </div>
                    {showFeedback && (
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {opt.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          {!submitted ? (
            <Button variant="primary" size="md" disabled={!selectedId} onClick={onSubmit}>
              Проверить ответ
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={onNext}>
              Следующий вопрос
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
