import type { ReactNode } from 'react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Pendiente', tone: 'neutral' },
  RUNNING: { label: 'En ejecución', tone: 'info' },
  RETRY_WAIT: { label: 'Reintento programado', tone: 'warning' },
  SUCCEEDED: { label: 'Completado', tone: 'success' },
  COMPLETED: { label: 'Completado', tone: 'success' },
  FAILED: { label: 'Fallido', tone: 'danger' },
  CANCELLED: { label: 'Cancelado', tone: 'neutral' },
  DRY_RUN: { label: 'Dry run', tone: 'info' },
  FULL: { label: 'Importación real', tone: 'success' },
  READY: { label: 'Listo', tone: 'success' },
  OFFLINE: { label: 'Sin conexión', tone: 'danger' },
  MODEL_MISSING: { label: 'Modelo no instalado', tone: 'warning' },
  HIGH: { label: 'Calidad alta', tone: 'success' },
  MEDIUM: { label: 'Calidad media', tone: 'warning' },
  LOW: { label: 'Calidad baja', tone: 'danger' },
  APPROVED: { label: 'Aprobado', tone: 'success' },
  NEEDS_REVIEW: { label: 'Requiere revisión', tone: 'warning' },
  REJECTED: { label: 'Rechazado', tone: 'danger' },
  SCHEDULED: { label: 'Programado', tone: 'neutral' },
  FINISHED: { label: 'Finalizado', tone: 'success' },
};

const TONE_CLASSES: Record<Tone, string> = {
  success: 'border-success/30 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  danger: 'border-danger/30 bg-danger/10 text-danger',
  info: 'border-info/30 bg-info/10 text-info',
  neutral: 'border-border bg-surface-elevated text-text-secondary',
};

const DOT_CLASSES: Record<Tone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-text-secondary',
};

interface StatusBadgeProps {
  status: string | null | undefined;
  label?: string;
  pulse?: boolean;
}

export function StatusBadge({ status, label, pulse = false }: StatusBadgeProps) {
  const key = (status ?? '').toUpperCase();
  const entry = STATUS_MAP[key] ?? { label: status ?? 'Desconocido', tone: 'neutral' as Tone };
  const display = label ?? entry.label;
  const animate = pulse || key === 'RUNNING' || key === 'PENDING';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[entry.tone]}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${DOT_CLASSES[entry.tone]} ${animate ? 'animate-pulse motion-reduce:animate-none' : ''}`}
      />
      {display}
    </span>
  );
}

export function ToneBadge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
