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
  DRY_RUN: { label: 'Simulación', tone: 'info' },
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
  success: 'border-success/25 bg-success/8 text-success',
  warning: 'border-warning/25 bg-warning/8 text-warning',
  danger: 'border-danger/25 bg-danger/8 text-danger',
  info: 'border-info/25 bg-info/8 text-info',
  neutral: 'border-border bg-surface-elevated text-text-secondary',
};

const DOT_CLASSES: Record<Tone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-info',
  neutral: 'bg-text-muted',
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
  const animate = pulse || key === 'RUNNING';

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[entry.tone]}`}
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
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
