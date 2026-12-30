'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  CreateIngestionRunRequest,
  CreateIngestionRunResponse,
  ProviderCheckResponse,
  ProviderCompetitionOption,
  ProviderItem,
} from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  COMPETITION_TYPE_OPTIONS,
  compareCompetitionsByCountryAndName,
  competitionTypeLabel,
  isTopDivisionLeague,
  sortCompetitionCountries,
} from '@/lib/competitions';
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

function catalogSeasonSummary(competition: ProviderCompetitionOption): string {
  const { seasons } = competition;
  if (seasons.length === 0) return 'Sin temporadas';
  if (seasons.length === 1) return seasons[0] ?? '';
  return `${seasons[0]} … ${seasons[seasons.length - 1]} (${seasons.length})`;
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
  const catalog = provider.competitionCatalog ?? [];
  const totalSourceSeasons = catalog.reduce(
    (sum, competition) => sum + competition.seasons.length,
    0,
  );

  return (
    <article className="flex flex-col gap-4 rounded-[14px] border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium leading-snug text-text-primary">{provider.name}</h3>
            <StatusBadge status={provider.decision} />
          </div>
          <p className="mt-1.5 text-xs text-text-secondary">
            {provider.kind} · {provider.licenseName}
          </p>
        </div>
        <button
          type="button"
          onClick={onCheck}
          disabled={checking}
          className="btn btn-secondary btn-sm shrink-0"
        >
          <RefreshCw
            size={14}
            strokeWidth={1.5}
            aria-hidden="true"
            className={checking ? 'animate-spin motion-reduce:animate-none' : ''}
          />
          {checking ? 'Comprobando…' : 'Comprobar'}
        </button>
      </div>

      <p className="text-[13px] leading-relaxed text-text-secondary">{provider.description}</p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
        <div>
          <dt className="text-text-muted">Cobertura</dt>
          <dd className="mt-0.5 leading-relaxed text-text-primary">
            {catalog.length > 0
              ? `${formatNumber(catalog.length)} competiciones · ${formatNumber(totalSourceSeasons)} temporadas`
              : provider.availableCompetitions.join(', ') || '—'}
          </dd>
        </div>
        <div>
          <dt className="text-text-muted">Temporadas</dt>
          <dd className="mt-0.5 leading-relaxed tabular-nums text-text-primary">
            {provider.seasons.length > 0
              ? `${provider.seasons[0]} … ${provider.seasons[provider.seasons.length - 1]} (${provider.seasons.length})`
              : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-text-muted">Uso comercial / ML</dt>
          <dd className="mt-0.5 text-text-primary">
            {provider.commercialUseAllowed === null
              ? '—'
              : provider.commercialUseAllowed
                ? 'Sí'
                : 'No'}{' '}
            /{' '}
            {provider.mlTrainingAllowed === null ? '—' : provider.mlTrainingAllowed ? 'Sí' : 'No'}
          </dd>
        </div>
        <div>
          <dt className="text-text-muted">Último chequeo</dt>
          <dd className="mt-0.5 text-text-primary">
            {provider.lastCheckedAt ? formatRelativeOrDate(provider.lastCheckedAt) : 'Sin comprobar'}
          </dd>
        </div>
      </dl>

      {provider.lastCheckMessage ? (
        <p className="rounded-[10px] border border-border bg-background/50 px-3 py-2.5 text-xs leading-relaxed text-text-secondary">
          {provider.lastCheckMessage}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs">
        <a
          href={provider.homepageUrl}
          target="_blank"
          rel="noreferrer"
          className="link inline-flex items-center gap-1.5"
        >
          Sitio del proveedor
          <ExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
        </a>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex items-center gap-1.5 text-text-secondary transition-colors hover:text-text-primary"
          aria-expanded={open}
        >
          {open ? 'Ocultar detalle' : 'Campos, notas y catálogo'}
          {open ? (
            <ChevronUp size={14} strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>

      {open ? (
        <div className="space-y-3 border-t border-border pt-4 text-xs leading-relaxed text-text-secondary">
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
          {catalog.length > 0 ? (
            <div>
              <p className="mb-2 text-text-primary">Catálogo de competiciones</p>
              <ul className="max-h-64 space-y-1 overflow-y-auto rounded-[10px] border border-border bg-background/50 p-2">
                {catalog.map((competition) => (
                  <li
                    key={competition.key}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-1.5 py-1.5"
                  >
                    <span className="text-text-primary">{competition.name}</span>
                    <span className="text-text-secondary">
                      {competition.country ?? 'Sin país'} ·{' '}
                      {competitionTypeLabel(competition.type)} ·{' '}
                      {catalogSeasonSummary(competition)} ·{' '}
                      <span className="font-mono text-[11px]">{competition.key}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function RunDetailPanel({ runId, onClose }: { runId: string; onClose: () => void }) {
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
    <div className="space-y-5 border-t border-border pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-primary">Detalle de la ejecución</p>
          <p className="mt-1 break-all font-mono text-xs text-text-secondary">{data.id}</p>
          <p className="mt-1 text-xs text-text-muted">
            {data.providerKey} ·{' '}
            {data.mode === 'DRY_RUN' ? 'Simulación (dry run)' : 'Importación real'} · solicitada{' '}
            {formatDateTime(data.requestedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={data.status} />
          <button type="button" onClick={onClose} className="btn btn-ghost btn-sm">
            <X size={14} strokeWidth={1.5} aria-hidden="true" />
            Cerrar
          </button>
        </div>
      </div>

      {data.errorMessage ? (
        <ErrorBanner
          error={new Error(data.errorMessage)}
          title={data.errorCode ? `Error: ${data.errorCode}` : 'La importación falló'}
        />
      ) : null}

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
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
          <div key={label} className="inset px-3 py-2.5">
            <dt className="text-xs text-text-muted">{label}</dt>
            <dd className="mt-0.5 text-sm font-medium tabular-nums text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>

      {data.errors.length > 0 ? (
        <div className="space-y-2">
          <h4 className="text-xs font-medium text-text-primary">
            Errores e incidencias registradas ({data.errors.length})
          </h4>
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {data.errors.map((error) => (
              <li key={error.id} className="rounded-[10px] border border-danger/25 bg-danger/8 p-3 text-xs">
                <p className="font-medium text-text-primary">
                  {error.stage} · {error.code}
                </p>
                <p className="mt-1 leading-relaxed text-text-secondary">{error.message}</p>
                {error.sourceRef ? (
                  <p className="mt-1 break-all font-mono text-[11px] text-text-muted">
                    {error.sourceRef}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {data.summary ? (
        <details className="inset px-3 py-2.5 text-xs">
          <summary className="cursor-pointer text-text-primary">Resumen técnico</summary>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-text-secondary">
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
  const [competitionText, setCompetitionText] = useState('');
  const [selectedCompetitions, setSelectedCompetitions] = useState<string[]>([]);
  const [competitionCountry, setCompetitionCountry] = useState('');
  const [competitionType, setCompetitionType] = useState('');
  const [seasons, setSeasons] = useState('');
  const [dryRun, setDryRun] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const runs = useIngestionRuns({ page, pageSize: 8 });
  const providerList = useMemo(() => providers.data?.items ?? [], [providers.data]);
  const selectedProvider = providerList.find((provider) => provider.key === providerKey) ?? null;
  const catalog = useMemo(
    () => selectedProvider?.competitionCatalog ?? [],
    [selectedProvider],
  );
  const hasCatalog = catalog.length > 0;
  const catalogCountryGroups = useMemo(
    () =>
      sortCompetitionCountries(
        catalog
          .map((competition) => competition.country)
          .filter((value): value is string => Boolean(value)),
      ),
    [catalog],
  );
  const visibleCatalog = useMemo(
    () =>
      [...catalog]
        .filter(
          (competition) =>
            (!competitionCountry || competition.country === competitionCountry) &&
            (!competitionType || competition.type?.toUpperCase() === competitionType),
        )
        .sort(compareCompetitionsByCountryAndName),
    [catalog, competitionCountry, competitionType],
  );
  const selectedCompetitionSet = useMemo(
    () => new Set(selectedCompetitions),
    [selectedCompetitions],
  );
  const topLeagueKeys = useMemo(
    () =>
      [...catalog]
        .filter(
          (competition) =>
            (!competitionCountry || competition.country === competitionCountry) &&
            isTopDivisionLeague(competition),
        )
        .map((competition) => competition.key),
    [catalog, competitionCountry],
  );
  const allVisibleSelected =
    visibleCatalog.length > 0 &&
    visibleCatalog.every((competition) => selectedCompetitionSet.has(competition.key));

  const providerSummary = useMemo(() => {
    const total = providerList.length;
    const approved = providerList.filter((provider) => provider.decision === 'APPROVED').length;
    const review = providerList.filter((provider) => provider.decision === 'NEEDS_REVIEW').length;
    return { total, approved, review };
  }, [providerList]);

  function selectRun(runId: string) {
    router.replace(`/centro-datos?run=${encodeURIComponent(runId)}`, { scroll: false });
  }

  function closeRun() {
    router.replace('/centro-datos', { scroll: false });
  }

  function handleProviderChange(key: string) {
    setProviderKey(key);
    const provider = providerList.find((item) => item.key === key);
    const defaults = provider?.defaultCompetitions ?? [];
    setCompetitionText(defaults.join(', '));
    setSelectedCompetitions(defaults);
    setCompetitionCountry('');
    setCompetitionType('');
    setSeasons('');
    setFormError(null);
  }

  function toggleCatalogCompetition(key: string) {
    setSelectedCompetitions((current) =>
      current.includes(key)
        ? current.filter((value) => value !== key)
        : [...current, key],
    );
  }

  function applyCatalogFilter(nextCountry: string, nextType: string) {
    setCompetitionCountry(nextCountry);
    setCompetitionType(nextType);
    setSelectedCompetitions(
      catalog
        .filter(
          (competition) =>
            (!nextCountry || competition.country === nextCountry) &&
            (!nextType || competition.type?.toUpperCase() === nextType),
        )
        .map((competition) => competition.key),
    );
  }

  function selectVisibleCompetitions() {
    setSelectedCompetitions(visibleCatalog.map((competition) => competition.key));
  }

  function selectTopLeagues() {
    setCompetitionType('');
    setSelectedCompetitions(topLeagueKeys);
  }

  function resetToDefaults() {
    setCompetitionCountry('');
    setCompetitionType('');
    setSelectedCompetitions(selectedProvider?.defaultCompetitions ?? []);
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
    if (hasCatalog && selectedCompetitions.length === 0) {
      setFormError('Selecciona al menos una competición o pulsa «Por defecto».');
      return;
    }
    const competitionList = hasCatalog ? selectedCompetitions : splitList(competitionText);
    const seasonList = splitList(seasons);
    if (competitionList && competitionList.length > 0) body.competitions = competitionList;
    if (seasonList) body.seasons = seasonList;
    setFormError(null);
    createRunMutation.mutate(body);
  }

  return (
    <div className="space-y-8">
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
        <section aria-labelledby="proveedores-title" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="proveedores-title" className="text-[15px] font-medium text-text-primary">
                Proveedores de datos
              </h2>
              <p className="mt-1 text-[13px] text-text-secondary">
                {formatNumber(providerSummary.total)} registrados ·{' '}
                {formatNumber(providerSummary.approved)} aprobados ·{' '}
                {formatNumber(providerSummary.review)}{' '}
                {providerSummary.review === 1 ? 'requiere revisión' : 'requieren revisión'}
              </p>
            </div>
            <p className="text-xs text-text-muted">
              Comprobar un proveedor solo verifica su disponibilidad, no importa datos
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {providers.data.items.map((provider) => (
              <ProviderCard
                key={provider.key}
                provider={provider}
                checking={checkMutation.isPending && checkMutation.variables === provider.key}
                onCheck={() => checkMutation.mutate(provider.key)}
              />
            ))}
          </div>
        </section>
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
          description="Elige proveedor, competiciones y temporadas. Valida primero con una simulación antes de escribir en SQLite."
          className="lg:col-span-2"
        >
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              submitImport();
            }}
          >
            <div>
              <label htmlFor="provider" className="label">
                Proveedor
              </label>
              <select
                id="provider"
                value={providerKey}
                onChange={(event) => handleProviderChange(event.target.value)}
                className="select"
              >
                <option value="">Selecciona un proveedor…</option>
                {providerList.map((provider) => (
                  <option key={provider.key} value={provider.key}>
                    {provider.name}
                  </option>
                ))}
              </select>
            </div>

            {hasCatalog ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="label mb-0">Competiciones</span>
                  <span className="font-mono text-xs tabular-nums text-text-muted">
                    {formatNumber(selectedCompetitionSet.size)} seleccionadas
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="import-competition-country"
                      className="block text-xs text-text-muted"
                    >
                      País
                    </label>
                    <select
                      id="import-competition-country"
                      value={competitionCountry}
                      onChange={(event) =>
                        applyCatalogFilter(event.target.value, competitionType)
                      }
                      className="select mt-1"
                    >
                      <option value="">Todos</option>
                      <optgroup label="Países">
                        {catalogCountryGroups.domestic.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </optgroup>
                      {catalogCountryGroups.international.length > 0 ? (
                        <optgroup label="Organismos internacionales">
                          {catalogCountryGroups.international.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </optgroup>
                      ) : null}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="import-competition-type"
                      className="block text-xs text-text-muted"
                    >
                      Tipo
                    </label>
                    <select
                      id="import-competition-type"
                      value={competitionType}
                      onChange={(event) =>
                        applyCatalogFilter(competitionCountry, event.target.value)
                      }
                      className="select mt-1"
                    >
                      <option value="">Todos</option>
                      {COMPETITION_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={selectVisibleCompetitions}
                    aria-pressed={allVisibleSelected}
                    className={`btn btn-sm ${
                      allVisibleSelected
                        ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15'
                        : 'btn-secondary'
                    }`}
                  >
                    {competitionCountry || competitionType ? 'Todas las visibles' : 'Todas'}
                  </button>
                  <button
                    type="button"
                    onClick={selectTopLeagues}
                    disabled={topLeagueKeys.length === 0}
                    className="btn btn-secondary btn-sm"
                  >
                    {competitionCountry ? 'Solo la liga' : 'Primeras divisiones'}
                  </button>
                  <button type="button" onClick={resetToDefaults} className="btn btn-ghost btn-sm">
                    Por defecto
                  </button>
                </div>

                {visibleCatalog.length === 0 ? (
                  <p className="inset px-3 py-2.5 text-xs text-text-secondary">
                    No hay competiciones con estos filtros.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto rounded-[10px] border border-border bg-background/50">
                    <ul className="divide-y divide-border/70">
                      {visibleCatalog.map((competition) => {
                        const checked = selectedCompetitionSet.has(competition.key);
                        return (
                          <li key={competition.key}>
                            <label
                              className={`flex cursor-pointer items-start gap-2.5 px-3 py-2.5 text-xs transition-colors ${
                                checked ? 'bg-surface-elevated/60' : 'hover:bg-surface-elevated/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCatalogCompetition(competition.key)}
                                className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
                              />
                              <span className="min-w-0">
                                <span className="block text-[13px] font-medium leading-snug text-text-primary">
                                  {competition.name}
                                </span>
                                <span className="mt-0.5 block leading-relaxed text-text-secondary">
                                  {competition.country ?? 'Sin país'} ·{' '}
                                  {competitionTypeLabel(competition.type)} ·{' '}
                                  {catalogSeasonSummary(competition)} ·{' '}
                                  <span className="font-mono text-[11px]">{competition.key}</span>
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label htmlFor="competitions" className="label">
                  Competiciones (separadas por coma)
                </label>
                <input
                  id="competitions"
                  type="text"
                  value={competitionText}
                  onChange={(event) => setCompetitionText(event.target.value)}
                  placeholder={
                    selectedProvider?.availableCompetitions.join(', ') ?? 'en.1, es.1'
                  }
                  className="input"
                />
                {selectedProvider ? (
                  <p className="mt-1.5 text-xs text-text-muted">
                    Disponibles: {selectedProvider.availableCompetitions.join(', ')}
                  </p>
                ) : null}
              </div>
            )}

            <div>
              <label htmlFor="seasons" className="label">
                Temporadas
              </label>
              <input
                id="seasons"
                type="text"
                value={seasons}
                onChange={(event) => setSeasons(event.target.value)}
                placeholder={
                  selectedProvider && selectedProvider.seasons.length > 0
                    ? `Vacío = todas (${selectedProvider.seasons[0]} … ${selectedProvider.seasons[selectedProvider.seasons.length - 1]})`
                    : 'Vacío = todas las disponibles'
                }
                className="input"
              />
              <p className="mt-1.5 text-xs text-text-muted">
                Separa varias temporadas con comas. Si lo dejas vacío se importan todas las
                disponibles de las competiciones marcadas.
              </p>
            </div>

            <fieldset>
              <legend className="label">Modo de ejecución</legend>
              <div className="grid grid-cols-2 gap-2">
                <label
                  className={`flex cursor-pointer items-start gap-2 rounded-[10px] border p-3 transition-colors ${
                    dryRun
                      ? 'border-primary/40 bg-primary/8'
                      : 'border-border hover:bg-surface-elevated/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="ingestion-mode"
                    checked={dryRun}
                    onChange={() => setDryRun(true)}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
                  />
                  <span>
                    <span className="block text-[13px] font-medium text-text-primary">
                      Simulación
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-text-secondary">
                      Descarga y valida sin escribir en SQLite
                    </span>
                  </span>
                </label>
                <label
                  className={`flex cursor-pointer items-start gap-2 rounded-[10px] border p-3 transition-colors ${
                    !dryRun
                      ? 'border-primary/40 bg-primary/8'
                      : 'border-border hover:bg-surface-elevated/50'
                  }`}
                >
                  <input
                    type="radio"
                    name="ingestion-mode"
                    checked={!dryRun}
                    onChange={() => setDryRun(false)}
                    className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
                  />
                  <span>
                    <span className="block text-[13px] font-medium text-text-primary">
                      Importación real
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-text-secondary">
                      Inserta o actualiza registros de forma idempotente
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            {formError ? (
              <ErrorBanner error={new Error(formError)} title="No se pudo lanzar la importación" />
            ) : null}

            <button
              type="submit"
              disabled={createRunMutation.isPending}
              className="btn btn-primary w-full sm:w-auto"
            >
              <Play size={16} strokeWidth={1.5} aria-hidden="true" />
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
          description="Selecciona una ejecución para ver sus contadores, incidencias y errores."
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
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="table-head">
                    <tr>
                      <th>Solicitud</th>
                      <th>Proveedor</th>
                      <th>Modo</th>
                      <th>Estado</th>
                      <th className="text-right">Leídos</th>
                      <th className="text-right">Insertados</th>
                      <th className="text-right">Duración</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.data.items.map((run) => {
                      const active = selectedRunId === run.id;
                      return (
                        <tr
                          key={run.id}
                          className={`border-b border-border/70 transition-colors last:border-0 ${
                            active ? 'bg-surface-elevated' : 'hover:bg-surface-elevated/40'
                          }`}
                        >
                          <td className="table-cell">
                            <button
                              type="button"
                              onClick={() => selectRun(run.id)}
                              aria-current={active ? 'true' : undefined}
                              className="text-left text-text-primary hover:text-primary"
                            >
                              <span className="block whitespace-nowrap">
                                {formatDateTime(run.requestedAt)}
                              </span>
                              <span className="mt-0.5 block font-mono text-[11px] text-text-muted">
                                {run.id.slice(0, 16)}…
                              </span>
                            </button>
                          </td>
                          <td className="table-cell font-mono text-[11px] text-text-secondary">
                            {run.providerKey}
                          </td>
                          <td className="table-cell">
                            <StatusBadge status={run.mode} />
                          </td>
                          <td className="table-cell">
                            <StatusBadge status={run.status} />
                          </td>
                          <td className="table-cell text-right tabular-nums text-text-primary">
                            {formatNumber(run.matchesRead)}
                          </td>
                          <td className="table-cell text-right tabular-nums text-text-primary">
                            {formatNumber(run.recordsInserted)}
                          </td>
                          <td className="table-cell text-right tabular-nums text-text-secondary">
                            {formatDuration(run.durationMs)}
                          </td>
                        </tr>
                      );
                    })}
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

          {selectedRunId ? (
            <div className="mt-5">
              <RunDetailPanel runId={selectedRunId} onClose={closeRun} />
            </div>
          ) : null}
        </Panel>
      </div>

      <InfoNote>
        <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" className="mr-1.5 inline" />
        MatchMind solo usa proveedores registrados con su fuente, licencia y decisión de uso, y
        guarda cada importación con sus contadores. Una importación repetida es idempotente: los
        registros ya existentes no se duplican.
      </InfoNote>
    </div>
  );
}
