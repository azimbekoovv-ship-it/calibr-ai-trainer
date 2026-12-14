import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "accent" | "high" | "mid" | "low" | "outline";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  mono?: boolean;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]",
  outline: "bg-transparent text-[var(--text-secondary)] border border-[var(--border-strong)]",
  accent: "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]",
  high: "bg-[var(--score-high-soft)] text-[var(--score-high)] border border-transparent",
  mid: "bg-[var(--score-mid-soft)] text-[var(--score-mid)] border border-transparent",
  low: "bg-[var(--score-low-soft)] text-[var(--score-low)] border border-transparent",
};

export function Badge({ className, tone = "neutral", mono, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap",
        mono && "font-mono tracking-tight",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}
