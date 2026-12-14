import { cn, getScoreTone } from "@/lib/utils/cn";

const strokeColor = {
  high: "var(--score-high)",
  mid: "var(--score-mid)",
  low: "var(--score-low)",
};

export function ScoreRing({
  score,
  size = 64,
  strokeWidth = 5,
  label,
  className,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const tone = getScoreTone(clamped);

  return (
    <div className={cn("inline-flex flex-col items-center gap-1", className)}>
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor[tone]}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono font-semibold tabular-nums leading-none"
            style={{ fontSize: size >= 72 ? 20 : size >= 56 ? 15 : 12, color: strokeColor[tone] }}
          >
            {clamped}
          </span>
          {size >= 64 && (
            <span className="font-mono text-[9px] text-[var(--text-tertiary)] mt-0.5">/100</span>
          )}
        </div>
      </div>
      {label && <span className="text-[11px] text-[var(--text-secondary)]">{label}</span>}
    </div>
  );
}

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const tone = getScoreTone(clamped);
  const toneStyle =
    tone === "high"
      ? "bg-[var(--score-high-soft)] text-[var(--score-high)]"
      : tone === "mid"
        ? "bg-[var(--score-mid-soft)] text-[var(--score-mid)]"
        : "bg-[var(--score-low-soft)] text-[var(--score-low)]";

  return (
    <span
      className={cn(
        "inline-flex items-center font-mono text-xs font-semibold tabular-nums px-2 py-0.5 rounded-md",
        toneStyle,
        className
      )}
    >
      {clamped}/100
    </span>
  );
}
