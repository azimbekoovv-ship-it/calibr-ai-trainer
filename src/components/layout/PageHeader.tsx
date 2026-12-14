import { cn } from "@/lib/utils/cn";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="space-y-1 max-w-2xl">
        {eyebrow && (
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--accent)]">
            {eyebrow}
          </div>
        )}
        <h2 className="text-2xl font-bold tracking-[-0.025em] text-[var(--text-primary)]">{title}</h2>
        {description && <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
