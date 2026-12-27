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
    <div className={`flex flex-col items-start gap-3 ${compact ? 'py-2' : 'py-6'}`}>
      <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-background/60">
        <Icon size={18} strokeWidth={1.5} aria-hidden="true" className="text-text-secondary" />
      </span>
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-text-primary">{title}</h3>
        <p className="max-w-md text-sm leading-relaxed text-text-secondary">{description}</p>
      </div>
      {action}
    </div>
  );
}
