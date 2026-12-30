import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-start gap-4 sm:flex-row sm:items-start ${compact ? 'py-2' : 'py-5'}`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-border bg-background/60">
        <Icon size={18} strokeWidth={1.5} aria-hidden="true" className="text-text-secondary" />
      </span>
      <div className="min-w-0 space-y-1.5">
        <h3 className="text-sm font-medium text-text-primary">{title}</h3>
        <p className="max-w-lg text-[13px] leading-relaxed text-text-secondary">{description}</p>
        {action ? <div className="pt-1.5">{action}</div> : null}
      </div>
    </div>
  );
}
