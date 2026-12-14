"use client";

import { useEffect, useState } from "react";
import { Clock, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function ExamTimer({
  initialSeconds,
  paused = false,
  onExpire,
}: {
  initialSeconds: number;
  paused?: boolean;
  onExpire?: () => void;
}) {
  const [remaining, setRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (paused) return;
    if (remaining <= 0) {
      onExpire?.();
      return;
    }
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, remaining, onExpire]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const isCritical = remaining <= 120;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-mono font-semibold tabular-nums transition-colors",
        isCritical
          ? "border-[var(--score-low)] bg-[var(--score-low-soft)] text-[var(--score-low)]"
          : "border-[var(--score-mid)] bg-[var(--score-mid-soft)] text-[var(--score-mid)]"
      )}
      title="Режим экзамена: подсказки и промежуточный разбор отключены"
    >
      {isCritical ? <ShieldAlert className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
      <span>ЭКЗАМЕН</span>
      <span>·</span>
      <span>{formatted}</span>
    </div>
  );
}
