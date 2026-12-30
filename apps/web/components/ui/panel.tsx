import type { ReactNode } from 'react';

interface PanelProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
  compact?: boolean;
}

export function Panel({
  title,
  description,
  actions,
  children,
  className = '',
  id,
  compact = false,
}: PanelProps) {
  return (
    <section
      id={id}
      aria-labelledby={id && title ? `${id}-title` : undefined}
      className={`rounded-[14px] border border-border bg-surface ${compact ? 'p-4' : 'p-5 sm:p-6'} ${className}`}
    >
      {title || actions ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2
                id={id && title ? `${id}-title` : undefined}
                className="text-[15px] font-medium leading-snug text-text-primary"
              >
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-text-secondary">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}
