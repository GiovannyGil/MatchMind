'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Database, Play, RefreshCw, ShieldCheck } from 'lucide-react';
import type {
  CreateIngestionRunRequest,
  CreateIngestionRunResponse,
  ProviderCheckResponse,
  ProviderItem,
} from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge } from '@/components/ui/status-badge';
import { useIngestionRun, useIngestionRuns, useProviders } from '@/lib/queries';
import { apiPost } from '@/services/api';
import {
  errorMessage,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatRelativeOrDate,
} from '@/lib/format';

function splitList(value: string): string[] | undefined {
  const items = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function ProviderCard({
  provider,
  onCheck,
  checking,
}: {
  provider: ProviderItem;
  onCheck: () => void;
  checking: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium text-text-primary">{provider.name}</h3>
            <StatusBadge status={provider.decision} />
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {provider.kind} · {provider.licenseName}
          </p>
        </div>
        <button
          type="button"
          onClick={onCheck}
          disabled={checking}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-border px-2.5 text-xs text-text-primary transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={13}
            strokeWidth={1.5}
            aria-hidden="true"
            className={checking ? 'animate-spin motion-reduce:animate-none' : ''}
          />
          {checking ? 'Comprobando…' : 'Comprobar'}
        </button>
      </div>

      <p className="text-xs leading-relaxed text-text-secondary">{provider.description}</p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="text-text-secondary">Competiciones</dt>
          <dd className="mt-0.5 text-text-primary">{provider.availableCompetitions.join(', ') || '—'}</dd>
        </div>
        <div>
          <dt className="text-text-secondary">Temporadas</dt>
          <dd className="mt-0.5 text-text-primary">
            {provider.seasons.length > 0
              ? `${provider.seasons[0]} … ${provider.seasons[provider.seasons.length - 1]} (${provider.seasons.length})`
              : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Uso comercial / ML</dt>
          <dd className="mt-0.5 text-text-primary">
            {provider.commercialUseAllowed === null ? '—' : provider.commercialUseAllowed ? 'Sí' : 'No'} /{' '}
            {provider.mlTrainingAllowed === null ? '—' : provider.mlTrainingAllowed ? 'Sí' : 'No'}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Último chequeo</dt>
          <dd className="mt-0.5 text-text-primary">
            {provider.lastCheckedAt ? formatRelativeOrDate(provider.lastCheckedAt) : 'Sin comprobar'}
          </dd>
        </div>
      </dl>

      {provider.lastCheckMessage ? (
        <p className="rounded-lg border border-border bg-background/50 p-2.5 text-xs leading-relaxed text-text-secondary">
          {provider.lastCheckMessage}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a
          href={provider.homepageUrl}
          target="_blank"
          rel="noreferrer"
          className="text-primary hover:underline"
        >
          Sitio del proveedor
        </a>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="text-text-secondary hover:text-text-primary"
          aria-expanded={open}
        >
          {open ? 'Ocultar detalle' : 'Campos y notas'}
        </button>
      </div>

      {open ? (
        <div className="space-y-2 border-t border-border pt-3 text-xs text-text-secondary">
          <p>
            <span className="text-text-primary">Disponibles:</span>{' '}
            {provider.fieldsAvailable.join(', ') || '—'}
          </p>
          <p>
            <span className="text-text-primary">No disponibles:</span>{' '}
            {provider.fieldsNotAvailable.join(', ') || '—'}
          </p>
          {provider.notes.length > 0 ? (
            <ul className="list-inside list-disc space-y-1">
              {provider.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function RunDetailPanel({ runId }: { runId: string }) {
  const run = useIngestionRun(runId);

  if (run.isLoading) return <LoadingBlock label="Cargando detalle de la importación…" />;
  if (run.isError) {
    return (
      <ErrorBanner
        error={run.error}
        onRetry={() => void run.refetch()}
        title="No se pudo cargar la importación"
      />
    );
  }
  if (!run.data) return null;
  const data = run.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-text-primary">{data.id}</p>
          <p className="mt-1 text-xs text-text-secondary">
            {data.providerKey} · {data.mode === 'DRY_RUN' ? 'Simulación (dry run)' : 'Importación real'} ·
            solicitada {formatDateTime(data.requestedAt)}
          </p>
        </div>
        <StatusBadge status={data.status} />
      </div>

      {data.errorMessage ? (
        <ErrorBanner
          error={new Error(data.errorMessage)}
          title={data.errorCode ? `Error: ${data.errorCode}` : 'La importación falló'}
        />
      ) : null}

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Archivos', formatNumber(data.filesProcessed)],
          ['Competiciones', formatNumber(data.competitions)],
          ['Temporadas', formatNumber(data.seasons)],
          ['Equipos', formatNumber(data.teams)],
          ['Partidos leídos', formatNumber(data.matchesRead)],
          ['Finalizados', formatNumber(data.matchesFinished)],
          ['Programados', formatNumber(data.matchesScheduled)],
          ['Duración', formatDuration(data.durationMs)],
          ['Insertados', formatNumber(data.recordsInserted)],
          ['Actualizados', formatNumber(data.recordsUpdated)],
          ['Sin cambios', formatNumber(data.recordsSkipped)],
          ['Fallidos', formatNumber(data.recordsFailed)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-border bg-background/40 p-3">
            <dt className="text-[11px] text-text-secondary">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium tabular-nums text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      {data.errors.length > 0 ? (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-text-primary">Errores registrados</h4>
          <ul className="space-y-2">
            {data.errors.map((error) => (
              <li key={error.id} className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs">
                <p className="font-medium text-text-primary">
                  {error.stage} · {error.code}
                </p>
                <p className="mt-1 leading-relaxed text-text-secondary">{error.message}</p>
                {error.sourceRef ? (
                  <p className="mt-1 break-all text-text-secondary">{error.sourceRef}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.summary ? (
        <details className="rounded-lg border border-border bg-background/40 p-3 text-xs">
          <summary className="cursor-pointer text-text-primary">Resumen técnico</summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] text-text-secondary">
            {JSON.stringify(data.summary, null, 2)}
          </pre>
        </details>
      ) : null}
    </div>
  );
}

export function DataCenterView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const providers = useProviders();

  const selectedRunId = searchParams.get('run');
  const [page, setPage] = useState(1);
  const [providerKey, setProviderKey] = useState('');
  const [competitions, setCompetitions] = useState('');
  const [seasons, setSeasons] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const runs = useIngestionRuns({ page, pageSize: 8 });
  const providerList = useMemo(() => providers.data?.items ?? [], [providers.data]);
  const selectedProvider = providerList.find((provider) => provider.key === providerKey) ?? null;

  function selectRun(runId: string) {
    router.replace(`/centro-datos?run=${encodeURIComponent(runId)}`, { scroll: false });
  }

  function handleProviderChange(key: string) {
    setProviderKey(key);
    const provider = providerList.find((item) => item.key === key);
    setCompetitions(provider?.defaultCompetitions.join(', ') ?? '');
    setSeasons('');
    setFormError(null);
  }

  const checkMutation = useMutation({
    mutationFn: (key: string) => apiPost<ProviderCheckResponse>(`providers/${key}/check`),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['providers'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
  });

  const createRunMutation = useMutation({
    mutationFn: (body: CreateIngestionRunRequest) =>
      apiPost<CreateIngestionRunResponse>('ingestion/runs', body),
    onSuccess: (result) => {
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['ingestion-runs'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
      selectRun(result.runId);
    },
    onError: (error) => {
      setFormError(errorMessage(error));
    },
  });

  function submitImport() {
    if (!providerKey) {
      setFormError('Selecciona un proveedor antes de lanzar la importación.');
      return;
    }
    const body: CreateIngestionRunRequest = {
      provider: providerKey,
      dryRun,
    };
    const competitionList = splitList(competitions);
    const seasonList = splitList(seasons);
    if (competitionList) body.competitions = competitionList;
    if (seasonList) body.seasons = seasonList;
    setFormError(null);
    createRunMutation.mutate(body);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Centro de datos"
        description="Proveedores, importaciones trazables, contadores y errores. Las importaciones reales se ejecutan en segundo plano y se persisten en SQLite."
      />

      {providers.isLoading ? <LoadingBlock label="Cargando proveedores…" /> : null}
      {providers.isError ? (
        <ErrorBanner
          error={providers.error}
          onRetry={() => void providers.refetch()}
          title="No se pudieron cargar los proveedores"
        />
      ) : null}

      {providers.data ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {providers.data.items.map((provider) => (
            <ProviderCard
              key={provider.key}
              provider={provider}
              checking={checkMutation.isPending && checkMutation.variables === provider.key}
              onCheck={() => checkMutation.mutate(provider.key)}
            />
          ))}
        </div>
      ) : null}

      {checkMutation.isError ? (
        <ErrorBanner
          error={checkMutation.error}
          title="No se pudo comprobar el proveedor"
        />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel
          title="Nueva importación"
          description="Elige proveedor, competiciones y temporadas. Usa «Simulación» para validar sin escribir en la base."
          className="lg:col-span-2"
        >
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              submitImport();
            }}
          >
            <div>
              <label htmlFor="provider" className="block text-xs font-medium text-text-secondary">
                Proveedor
              </label>
              <select
                id="provider"
                value={providerKey}
                onChange={(event) => handleProviderChange(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-text-primary"
              >
                <option value="">Selecciona un proveedor…</option>
                {providerList.map((provider) => (
                  <option key={provider.key} value={provider.key}>
                    {provider.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="competitions" className="block text-xs font-medium text-text-secondary">
                Competiciones (separadas por coma)
              </label>
              <input
                id="competitions"
                type="text"
                value={competitions}
                onChange={(event) => setCompetitions(event.target.value)}
                placeholder={selectedProvider?.availableCompetitions.join(', ') ?? 'en.1, es.1'}
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-text-primary placeholder:text-text-secondary/70"
              />
              {selectedProvider ? (
                <p className="mt-1 text-[11px] text-text-secondary">
                  Disponibles: {selectedProvider.availableCompetitions.join(', ')}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="seasons" className="block text-xs font-medium text-text-secondary">
                Temporadas (separadas por coma)
              </label>
              <input
                id="seasons"
                type="text"
                value={seasons}
                onChange={(event) => setSeasons(event.target.value)}
                placeholder={
                  selectedProvider
                    ? `Vacío = todas (${selectedProvider.seasons[0]} … ${selectedProvider.seasons[selectedProvider.seasons.length - 1]})`
                    : '2024-25, 2025-26, 2026-27'
                }
                className="mt-1 h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-text-primary placeholder:text-text-secondary/70"
              />
            </div>

            <label className="flex items-start gap-2 rounded-lg border border-border bg-background/40 p-3 text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={dryRun}
                onChange={(event) => setDryRun(event.target.checked)}
                className="mt-0.5 accent-[var(--color-primary)]"
              />
              <span>
                <span className="block font-medium text-text-primary">Simulación (dry run)</span>
                Descarga y valida los archivos sin insertar partidos. Desmárcalo para importar de
                verdad en SQLite.
              </span>
            </label>

            {formError ? (
              <ErrorBanner error={new Error(formError)} title="No se pudo lanzar la importación" />
            ) : null}

            <button
              type="submit"
              disabled={createRunMutation.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-background transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play size={15} strokeWidth={1.5} aria-hidden="true" />
              {createRunMutation.isPending
                ? 'Lanzando…'
                : dryRun
                  ? 'Lanzar simulación'
                  : 'Importar de verdad'}
            </button>
          </form>
        </Panel>

        <Panel
          title="Historial de importaciones"
          description="Puedes seleccionar cualquier ejecución para ver sus contadores y errores."
          className="lg:col-span-3"
        >
          {runs.isLoading ? <LoadingBlock label="Cargando importaciones…" /> : null}
          {runs.isError ? (
            <ErrorBanner
              error={runs.error}
              onRetry={() => void runs.refetch()}
              title="No se pudo cargar el historial"
            />
          ) : null}
          {runs.data && runs.data.items.length === 0 ? (
            <EmptyState
              icon={Database}
              title="Sin importaciones todavía"
              description="Selecciona un proveedor y lanza una simulación o importación real."
            />
          ) : null}
          {runs.data && runs.data.items.length > 0 ? (
            <div className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-text-secondary">
                      <th className="py-2 pr-3 font-medium">Solicitud</th>
                      <th className="py-2 pr-3 font-medium">Modo</th>
                      <th className="py-2 pr-3 font-medium">Estado</th>
                      <th className="py-2 pr-3 text-right font-medium">Leídos</th>
                      <th className="py-2 pr-3 text-right font-medium">Insertados</th>
                      <th className="py-2 pr-3 text-right font-medium">Duración</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {runs.data.items.map((run) => (
                      <tr
                        key={run.id}
                        className={
                          selectedRunId === run.id ? 'bg-surface-elevated/60' : 'hover:bg-surface-elevated/30'
                        }
                      >
                        <td className="py-2 pr-3">
                          <button
                            type="button"
                            onClick={() => selectRun(run.id)}
                            className="text-left text-text-primary hover:text-primary"
                          >
                            {formatDateTime(run.requestedAt)}
                            <span className="block font-mono text-[10px] text-text-secondary">
                              {run.id.slice(0, 16)}…
                            </span>
                          </button>
                        </td>
                        <td className="py-2 pr-3">
                          <StatusBadge status={run.mode} />
                        </td>
                        <td className="py-2 pr-3">
                          <StatusBadge status={run.status} />
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums text-text-primary">
                          {formatNumber(run.matchesRead)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums text-text-primary">
                          {formatNumber(run.recordsInserted)}
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums text-text-secondary">
                          {formatDuration(run.durationMs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={runs.data.page}
                pageSize={runs.data.pageSize}
                total={runs.data.total}
                onPageChange={setPage}
              />
            </div>
          ) : null}
        </Panel>
      </div>

      {selectedRunId ? (
        <Panel
          title="Detalle de la importación"
          description="Trazabilidad completa de la ejecución seleccionada."
          actions={
            <button
              type="button"
              onClick={() => router.replace('/centro-datos', { scroll: false })}
              className="text-xs text-text-secondary hover:text-text-primary"
            >
              Cerrar detalle
            </button>
          }
        >
          <RunDetailPanel runId={selectedRunId} />
        </Panel>
      ) : null}

      <InfoNote>
        <ShieldCheck size={13} strokeWidth={1.5} aria-hidden="true" className="mr-1 inline" />
        MatchMind solo usa proveedores aprobados y registra cada importación con su fuente, licencia y
        contadores. Una importación repetida es idempotente: los registros ya existentes no se duplican.
      </InfoNote>
    </div>
  );
}
