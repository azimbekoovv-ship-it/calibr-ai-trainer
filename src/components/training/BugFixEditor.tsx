"use client";

import { useState } from "react";
import { Bug, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Textarea, FieldLabel } from "@/components/ui/Input";
import { VoiceButton } from "./VoiceButton";

export interface BugFixTask {
  title: string;
  language: string;
  context: string;
  code: string;
}

export function BugFixEditor({
  task,
  onSubmit,
  disabled,
}: {
  task: BugFixTask;
  onSubmit: (combinedAnswer: string, inputMode: "text" | "voice") => void;
  disabled?: boolean;
}) {
  const [bugsFound, setBugsFound] = useState("");
  const [fixedSolution, setFixedSolution] = useState("");
  const [usedVoice, setUsedVoice] = useState(false);

  const lines = task.code.split("\n");

  const handleSend = () => {
    if (!bugsFound.trim() && !fixedSolution.trim()) return;
    const composed = `Найденные ошибки:\n${bugsFound.trim()}\n\nПредложенное исправление:\n${fixedSolution.trim()}`;
    onSubmit(composed, usedVoice ? "voice" : "text");
    setBugsFound("");
    setFixedSolution("");
    setUsedVoice(false);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Bug className="h-4 w-4 text-[var(--score-low)]" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">{task.title}</span>
          </div>
          <Badge tone="outline" mono>
            {task.language}
          </Badge>
        </div>

        <div className="px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
          {task.context}
        </div>

        <div className="overflow-x-auto bg-[#111318] text-[#e7e8ec] p-4 font-mono text-xs leading-6">
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-4">
              <span className="w-6 shrink-0 select-none text-right text-[#626b7a]">{idx + 1}</span>
              <span className="whitespace-pre">{line || " "}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
        <div>
          <FieldLabel htmlFor="bugs-found" hint="Укажите строки и причины сбоев">
            1. Какие ошибки вы нашли в решении?
          </FieldLabel>
          <Textarea
            id="bugs-found"
            placeholder="Например: 1) Race condition при параллельной смене userId — устаревший ответ перезапишет новый; 2) Отсутствует проверка res.ok..."
            value={bugsFound}
            onChange={(e) => setBugsFound(e.target.value)}
            className="min-h-[84px]"
          />
        </div>

        <div>
          <FieldLabel htmlFor="fixed-solution" hint="Код, SQL или исправленный алгоритм">
            2. Как вы исправите это решение?
          </FieldLabel>
          <Textarea
            id="fixed-solution"
            placeholder="Опишите исправление или вставьте корректный код (AbortController, обработка ошибок, cleanup)..."
            value={fixedSolution}
            onChange={(e) => setFixedSolution(e.target.value)}
            className="min-h-[96px] font-mono text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <VoiceButton
            onTranscript={(text) => {
              setUsedVoice(true);
              setBugsFound((prev) => (prev ? `${prev} ${text}` : text));
            }}
          />
          <Button
            variant="primary"
            size="md"
            disabled={disabled || (!bugsFound.trim() && !fixedSolution.trim())}
            onClick={handleSend}
          >
            Отправить разбор ошибок
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
