'use client';

import { useState } from 'react';
import { FlaskConical, LineChart as LineChartIcon, Terminal } from 'lucide-react';
import type {
  EvaluationMetrics,
  EvaluationRunItem,
  EvaluationSegment,
  ModelVersionItem,
} from '@matchmind/shared-types';
import { CalibrationChart } from '@/components/charts/calibration-chart';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { useEvaluations, useModelVersions } from '@/lib/queries';
import {
  formatDate,
  formatDateTime,
  formatDecimal,
  formatNumber,
  formatPercent,
} from '@/lib/format';

function asMetrics(value: EvaluationRunItem['metrics']): EvaluationMetrics | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.sampleSize === 'number' &&
    typeof candidate.brierScore === 'number' &&
    typeof candidate.logLoss === 'number' &&
    typeof candidate.accuracy === 'number' &&
    Array.isArray(candidate.calibration)
  ) {
    return candidate as unknown as EvaluationMetrics;
  }
  return null;
}

function asSegments(value: EvaluationRunItem['segments']): EvaluationSegment[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is EvaluationSegment =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as EvaluationSegment).label === 'string' &&
      typeof (item as EvaluationSegment).sampleSize === 'number',
  );
}

function EvaluationDetail({ evaluation }: { evaluation: EvaluationRunItem }) {
  const metrics = asMetrics(evaluation.metrics);
  const segments = asSegments(evaluation.segments);

  if (!metrics) {
    return (
      <p className="text-xs text-text-secondary">
        La evaluación no tiene métricas con el formato esperado. Revisa el JSON original:{' '}
        <code className="break-all">{JSON.stringify(evaluation.metrics)}</code>
      </p>
    );
  }

  const rows: Array<{ label: string; model: number; baseline?: number; digits: number; kind?: 'percent' | 'number' }> = [
    { label: 'Brier score', model: metrics.brierScore, baseline: metrics.baselineBrierScore, digits: 4 },
    { label: 'Log loss', model: metrics.logLoss, baseline: metrics.baselineLogLoss, digits: 4 },
    {
      label: 'Acierto (accuracy)',
      model: metrics.accuracy,
      baseline: metrics.baselineAccuracy,
      digits: 1,
      kind: 'percent',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-text-primary">{evaluation.name}</h3>
          <p className="mt-0.5 text-xs text-text-secondary">
            {evaluation.modelName} v{evaluation.modelVersion} · {evaluation.modelType}
            {evaluation.competitionKey ? ` · ${evaluation.competitionKey}` : ''} ·{' '}
            {formatNumber(evaluation.sampleSize)} predicciones evaluadas
          </p>
          <p className="mt-1 text-xs text-text-secondary">
            Periodo: {formatDate(evaluation.periodFrom)} → {formatDate(evaluation.periodTo)} ·
            Guardada {formatDateTime(evaluation.createdAt)}
          </p>
        </div>
        <ToneBadge tone="info">{evaluation.datasetRef ?? 'Dataset no indicado'}</ToneBadge>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full max-w-xl text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-text-muted">
              <th className="py-2 pr-3 font-normal">Métrica</th>
              <th className="py-2 pr-3 text-right font-normal">Modelo</th>
              <th className="py-2 pr-3 text-right font-normal">Baseline (frecuencia base)</th>
              <th className="py-2 pr-3 text-right font-normal">Diferencia</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => {
              const format = (value: number) =>
                row.kind === 'percent' ? formatPercent(value, row.digits) : formatDecimal(value, row.digits);
              const diff =
                row.baseline !== undefined ? row.model - row.baseline : null;
              return (
                <tr key={row.label}>
                  <td className="py-2 pr-3 text-text-primary">{row.label}</td>
                  <td className="py-2 pr-3 text-right tabular-nums font-medium text-text-primary">
                    {format(row.model)}
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums text-text-secondary">
                    {row.baseline !== undefined ? format(row.baseline) : '—'}
                  </td>
                  <td
                    className={`py-2 pr-3 text-right tabular-nums ${
                      diff === null
                        ? 'text-text-secondary'
                        : diff < 0
                          ? 'text-success'
                          : diff > 0
                            ? 'text-danger'
                            : 'text-text-secondary'
                    }`}
                  >
                    {diff === null ? '—' : `${diff > 0 ? '+' : ''}${format(diff)}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs leading-relaxed text-text-secondary">
        En Brier score y log loss, valores más bajos son mejores; en accuracy, valores más altos son
        mejores. El baseline predice siempre las frecuencias históricas de victoria local, empate y
        victoria visitante sin mirar el partido.
      </p>

      <div className="grid gap-6 xl:grid-cols-2">
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-xs font-medium text-text-primary">
            <LineChartIcon size={14} strokeWidth={1.5} aria-hidden="true" />
            Curva de calibración
          </h3>
          <CalibrationChart data={metrics.calibration} height={280} />
          <p className="mt-2 text-xs leading-relaxed text-text-secondary">
            Agrupa las predicciones por confianza en el resultado elegido (cubos de 0.1) y compara la
            confianza media pronosticada con la frecuencia observada real.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-medium text-text-primary">Tabla de calibración</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-muted">
                    <th className="py-1.5 pr-3 font-normal">Cubo</th>
                    <th className="py-1.5 pr-3 text-right font-normal">Casos</th>
                    <th className="py-1.5 pr-3 text-right font-normal">Predicho</th>
                    <th className="py-1.5 text-right font-normal">Observado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metrics.calibration.map((bucket) => (
                    <tr key={bucket.bucket}>
                      <td className="py-1.5 pr-3 tabular-nums text-text-primary">{bucket.bucket}</td>
                      <td className="py-1.5 pr-3 text-right tabular-nums text-text-secondary">
                        {formatNumber(bucket.count)}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums text-text-primary">
                        {bucket.count > 0 ? formatPercent(bucket.predicted) : '—'}
                      </td>
                      <td className="py-1.5 text-right tabular-nums text-text-primary">
                        {bucket.count > 0 ? formatPercent(bucket.observed) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {segments.length > 0 ? (
            <div>
              <h3 className="mb-2 text-xs font-medium text-text-primary">Segmentos por temporada</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-text-muted">
                      <th className="py-1.5 pr-3 font-normal">Temporada</th>
                      <th className="py-1.5 pr-3 text-right font-normal">N</th>
                      <th className="py-1.5 pr-3 text-right font-normal">Brier</th>
                      <th className="py-1.5 pr-3 text-right font-normal">Log loss</th>
                      <th className="py-1.5 text-right font-normal">Acierto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {segments.map((segment) => (
                      <tr key={segment.label}>
                        <td className="py-1.5 pr-3 text-text-primary">{segment.label}</td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-text-secondary">
                          {formatNumber(segment.sampleSize)}
                        </td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-text-primary">
                          {formatDecimal(segment.brierScore, 4)}
                        </td>
                        <td className="py-1.5 pr-3 text-right tabular-nums text-text-primary">
                          {formatDecimal(segment.logLoss, 4)}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-text-primary">
                          {formatPercent(segment.accuracy)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {evaluation.parameters ? (
        <details className="inset p-3 text-xs">
          <summary className="cursor-pointer text-text-primary">Parámetros del backtest</summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] text-text-secondary">
            {JSON.stringify(evaluation.parameters, null, 2)}
          </pre>
        </details>
      ) : null}
    </div>
  );
}

function ModelVersionCard({ model }: { model: ModelVersionItem }) {
  return (
    <article className="flex flex-col gap-2 rounded-[12px] border border-border bg-background/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium text-text-primary">{model.label}</h3>
        <ToneBadge tone="neutral">
          {model.name} v{model.version}
        </ToneBadge>
      </div>
      {model.description ? (
        <p className="text-xs leading-relaxed text-text-secondary">{model.description}</p>
      ) : null}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        <div>
          <dt className="text-text-secondary">Algoritmo</dt>
          <dd className="mt-0.5 text-text-primary">{model.algorithm ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-text-secondary">Predicciones</dt>
          <dd className="mt-0.5 tabular-nums text-text-primary">
            {formatNumber(model.predictionsCount)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Registrado</dt>
          <dd className="mt-0.5 text-text-primary">{formatDateTime(model.trainedAt ?? model.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-text-secondary">Dataset</dt>
          <dd className="mt-0.5 break-words text-text-primary">{model.datasetRef ?? '—'}</dd>
        </div>
      </dl>
      {model.parameters ? (
        <details className="mt-1 text-xs">
          <summary className="cursor-pointer text-text-secondary hover:text-text-primary">
            Parámetros
          </summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded bg-background/50 p-2 font-mono text-[11px] text-text-secondary">
            {JSON.stringify(model.parameters, null, 2)}
          </pre>
        </details>
      ) : null}
    </article>
  );
}

export function ModelLabView() {
  const models = useModelVersions();
  const evaluations = useEvaluations({ page: 1, pageSize: 20 });
  const [selectedEvaluationId, setSelectedEvaluationId] = useState<string | null>(null);

  const evaluationItems = evaluations.data?.items ?? [];
  const selectedEvaluation =
    evaluationItems.find((item) => item.id === selectedEvaluationId) ?? evaluationItems[0] ?? null;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Laboratorio de modelos"
        description="Versiones de modelo registradas, backtesting walk-forward y evaluación temporal con métricas reales. No hay métricas simuladas en esta pantalla."
      />

      <Panel
        title="Versiones de modelo"
        description="Cada predicción queda vinculada a la versión de modelo que la generó."
      >
        {models.isLoading ? <LoadingBlock label="Cargando modelos…" /> : null}
        {models.isError ? (
          <ErrorBanner
            error={models.error}
            onRetry={() => void models.refetch()}
            title="No se pudieron cargar los modelos"
          />
        ) : null}
        {models.data && models.data.items.length === 0 ? (
          <EmptyState
            compact
            icon={FlaskConical}
            title="Sin versiones de modelo registradas"
            description="La versión poisson-baseline v1 se registrará automáticamente al completar el primer análisis desde Match Center."
          />
        ) : null}
        {models.data && models.data.items.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {models.data.items.map((model) => (
              <ModelVersionCard key={model.id} model={model} />
            ))}
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Evaluaciones walk-forward"
        description="Resultados persistidos de los backtests temporales. Se muestran solo métricas calculadas sobre datos reales."
      >
        {evaluations.isLoading ? <LoadingBlock label="Cargando evaluaciones…" /> : null}
        {evaluations.isError ? (
          <ErrorBanner
            error={evaluations.error}
            onRetry={() => void evaluations.refetch()}
            title="No se pudieron cargar las evaluaciones"
          />
        ) : null}
        {evaluations.data && evaluationItems.length === 0 ? (
          <EmptyState
            icon={FlaskConical}
            title="Sin evaluaciones guardadas"
            description="Ejecuta un backtest walk-forward desde la terminal con la API activa y datos importados suficientes. El resultado se subirá y aparecerá aquí con sus métricas, calibración y segmentos."
            action={
              <div className="flex items-start gap-2 rounded-[10px] border border-border bg-background/50 p-3 text-left text-xs">
                <Terminal size={14} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0 text-text-secondary" />
                <div className="space-y-1">
                  <p className="text-text-primary">Backtest de ejemplo (desde la raíz del repo):</p>
                  <code className="block font-mono text-[11px] text-text-secondary">
                    apps/analytics/.venv/Scripts/python -m matchmind.cli backtest --competition en.1
                    --seasons 2025-26 --upload
                  </code>
                  <p className="text-text-secondary">
                    Requiere al menos 60 partidos finalizados de entrenamiento previos; ajusta{' '}
                    <code className="font-mono">--min-train</code> si tu histórico es menor.
                  </p>
                </div>
              </div>
            }
          />
        ) : null}

        {evaluationItems.length > 0 ? (
          <div className="grid gap-6 xl:grid-cols-[260px_1fr]">
            <div className="min-w-0 space-y-1">
              <p className="mb-2 text-xs text-text-secondary">Evaluaciones guardadas</p>
              <ul className="space-y-1">
                {evaluationItems.map((item) => {
                  const active = selectedEvaluation?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedEvaluationId(item.id)}
                        aria-current={active ? 'true' : undefined}
                        className={`w-full rounded-[10px] border p-2.5 text-left text-xs transition-colors ${
                          active
                            ? 'border-primary/40 bg-primary/8'
                            : 'border-transparent hover:bg-surface-elevated'
                        }`}
                      >
                        <span className="block text-[13px] font-medium leading-snug text-text-primary">
                          {item.name}
                        </span>
                        <span className="mt-1 block text-text-secondary">
                          {item.modelName} v{item.modelVersion}
                        </span>
                        <span className="mt-1 block text-text-secondary">
                          {formatDate(item.createdAt)} · {formatNumber(item.sampleSize)} casos
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="min-w-0">
              {selectedEvaluation ? (
                <EvaluationDetail key={selectedEvaluation.id} evaluation={selectedEvaluation} />
              ) : null}
            </div>
          </div>
        ) : null}
      </Panel>

      <Panel title="Cómo interpretar la evaluación">
        <ul className="list-inside list-disc space-y-1.5 text-xs leading-relaxed text-text-secondary">
          <li>
            El backtest walk-forward entrena solo con partidos finalizados estrictamente anteriores a
            cada encuentro evaluado, reproduciendo un uso real sin fuga de información.
          </li>
          <li>
            <span className="text-text-primary">Brier score</span> mide el error cuadrático de las
            probabilidades 1X2; <span className="text-text-primary">log loss</span> penaliza más las
            predicciones seguras equivocadas; <span className="text-text-primary">accuracy</span>{' '}
            compara el resultado más probable con el real.
          </li>
          <li>
            La curva de calibración indica si cuando el modelo dice 60% de confianza, el evento
            ocurre aproximadamente el 60% de las veces. Es una señal de diagnóstico, no una garantía
            de resultados futuros.
          </li>
          <li>
            <StatusBadge status="APPROVED" label="Transparencia" /> Todas las métricas provienen de
            ejecuciones registradas; si no hay datos suficientes, el backtest se niega a inventarlos.
          </li>
        </ul>
      </Panel>

      <InfoNote>
        Próximas iteraciones del laboratorio (fuera del alcance actual): modelos Dixon-Coles, calibración
        isotónica/Platt, features de xG y cuotas cuando existan fuentes aprobadas. Hoy el único modelo
        es el baseline Poisson.
      </InfoNote>
    </div>
  );
}
