import { AlertTriangle, LoaderCircle, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { errorMessage } from '@/lib/format';

export function LoadingBlock({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-[13px] text-text-secondary" role="status">
      <LoaderCircle
        size={16}
        strokeWidth={1.5}
        aria-hidden="true"
        className="animate-spin motion-reduce:animate-none"
      />
      {label}
    </div>
  );
}

interface ErrorBannerProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
  compact?: boolean;
}

export function ErrorBanner({
  error,
  onRetry,
  title = 'No se pudo completar la operación',
  compact = false,
}: ErrorBannerProps) {
  const details =
    typeof error === 'object' &&
    error !== null &&
    'details' in error &&
    Array.isArray((error as { details?: unknown }).details)
      ? ((error as { details: unknown[] }).details.filter(
          (item) => typeof item === 'string',
        ) as string[])
      : [];

  return (
    <div
      role="alert"
      className={`rounded-[10px] border border-danger/25 bg-danger/8 text-text-primary ${compact ? 'p-2.5' : 'p-3.5'}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          size={16}
          strokeWidth={1.5}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-danger"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[13px] font-medium">{title}</p>
          <p className="text-xs leading-relaxed text-text-secondary">{errorMessage(error)}</p>
          {details.length > 0 ? (
            <ul className="list-inside list-disc space-y-0.5 text-xs leading-relaxed text-text-secondary">
              {details.slice(0, 5).map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          ) : null}
        </div>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm shrink-0">
            <RotateCw size={12} strokeWidth={1.5} aria-hidden="true" />
            Reintentar
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function InfoNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[10px] border border-border bg-background/50 px-3.5 py-3 text-xs leading-relaxed text-text-secondary">
      {children}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-[12px] border border-border bg-surface px-4 py-4">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-1.5 text-[28px] font-medium leading-none tabular-nums tracking-[-0.01em] text-text-primary">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-text-muted">{hint}</p> : null}
    </div>
  );
}

export function FormChip({ result }: { result: 'W' | 'D' | 'L' }) {
  const className =
    result === 'W'
      ? 'bg-success/15 text-success'
      : result === 'D'
        ? 'bg-warning/15 text-warning'
        : 'bg-danger/15 text-danger';
  const label = result === 'W' ? 'G' : result === 'D' ? 'E' : 'P';
  return (
    <span
      title={result === 'W' ? 'Victoria' : result === 'D' ? 'Empate' : 'Derrota'}
      className={`inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}
