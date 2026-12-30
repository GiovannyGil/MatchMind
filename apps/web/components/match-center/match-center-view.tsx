'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  CalendarDays,
  ExternalLink,
  Play,
  Search,
  Shield,
} from 'lucide-react';
import type {
  AnalysisJobDetail,
  CreateAnalysisJobRequest,
  FixtureDetail,
  FormMatch,
  TeamFormSummary,
} from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, FormChip, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { useAnalysisJob, useFixture, useFixtures } from '@/lib/queries';
import { apiPost } from '@/services/api';
import { formatDateTime, formatDecimal, formatPercent } from '@/lib/format';

const ACTIVE_STATUSES = new Set(['PENDING', 'RUNNING', 'RETRY_WAIT']);

function FormMatchesList({ form }: { form: TeamFormSummary }) {
  if (form.matches.length === 0) {
    return (
      <p className="text-xs leading-relaxed text-text-secondary">
        Sin partidos previos como {form.venue === 'home' ? 'local' : 'visitante'} antes de la fecha
        del encuentro.
      </p>
    );
  }
  return (
    <ul className="space-y-1.5">
      {form.matches.slice(0, 5).map((match: FormMatch) => (
        <li key={match.fixtureId} className="flex items-center justify-between gap-2 text-xs">
          <span className="flex min-w-0 items-center gap-2">
            <FormChip result={match.result} />
            <Link
              href={`/partidos?fixture=${match.fixtureId}`}
              className="truncate text-text-primary transition-colors hover:text-primary"
            >
              {match.venue === 'home' ? 'vs' : '@'} {match.opponentName}
            </Link>
          </span>
          <span className="shrink-0 font-mono tabular-nums text-text-secondary">
            {match.homeScore}–{match.awayScore}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TeamFormCard({ form, label }: { form: TeamFormSummary; label: string }) {
  return (
    <div className="inset p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-text-muted">{label}</p>
          <p className="mt-0.5 text-sm font-medium text-text-primary">{form.teamName}</p>
        </div>
        <div
          className="flex max-w-full flex-wrap gap-1"
          aria-label={`${form.wins} victorias, ${form.draws} empates, ${form.losses} derrotas`}
        >
          {form.matches.map((match) => (
            <FormChip key={match.fixtureId} result={match.result} />
          ))}
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-text-secondary">Goles a favor</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
            {formatDecimal(form.avgGoalsFor, 2)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">En contra</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
            {formatDecimal(form.avgGoalsAgainst, 2)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Puntos/partido</dt>
          <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
            {formatDecimal(form.pointsPerMatch, 2)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-text-muted">
        Muestra: {form.sampleSize} de {form.windowSize} partidos previos
      </p>
      <div className="mt-3 border-t border-border pt-3">
        <FormMatchesList form={form} />
      </div>
    </div>
  );
}

function AnalysisJobPanel({
  fixture,
  jobId,
  onJobCreated,
}: {
  fixture: FixtureDetail;
  jobId: string | null;
  onJobCreated: (job: AnalysisJobDetail) => void;
}) {
  const queryClient = useQueryClient();
  const job = useAnalysisJob(jobId);
  const [submitError, setSubmitError] = useState<unknown>(null);

  const createJob = useMutation({
    mutationFn: (fixtureId: string) =>
      apiPost<AnalysisJobDetail>('analysis-jobs', {
        fixtureId,
      } satisfies CreateAnalysisJobRequest),
    onSuccess: (created) => {
      setSubmitError(null);
      onJobCreated(created);
      void queryClient.invalidateQueries({ queryKey: ['analysis-jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['fixture', fixture.id] });
      void queryClient.invalidateQueries({ queryKey: ['fixtures'] });
      void queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
    onError: (error) => {
      setSubmitError(error);
    },
  });

  const current = job.data;
  const status = current?.status;
  const isActive = status ? ACTIVE_STATUSES.has(status) : false;
  const result = current?.resultPayload ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h3 className="text-sm font-medium text-text-primary">Motor estadístico</h3>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            Modelo Poisson con ventanas ponderadas por recencia, ajuste a medias de la liga y
            simulación Monte Carlo reproducible. La fecha de corte por defecto es el inicio del
            partido o el instante actual, lo que ocurra primero.
          </p>
        </div>
        <button
          type="button"
          onClick={() => createJob.mutate(fixture.id)}
          disabled={createJob.isPending || isActive}
          className="btn btn-primary shrink-0"
        >
          <Play size={15} strokeWidth={1.5} aria-hidden="true" />
          {createJob.isPending
            ? 'Solicitando…'
            : isActive
              ? 'Análisis en curso…'
              : current
                ? 'Ejecutar nuevo análisis'
                : 'Ejecutar análisis'}
        </button>
      </div>

      {submitError ? (
        <ErrorBanner error={submitError} title="No se pudo solicitar el análisis" />
      ) : null}

      {jobId ? (
        job.isLoading ? (
          <LoadingBlock label="Cargando trabajo de análisis…" />
        ) : job.isError ? (
          <ErrorBanner
            error={job.error}
            onRetry={() => void job.refetch()}
            title="No se pudo cargar el análisis"
          />
        ) : current ? (
          <div className="inset space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={current.status} />
                <span className="break-all font-mono text-xs text-text-muted">{current.id}</span>
              </div>
              <span className="text-xs text-text-secondary">
                Corte: {formatDateTime(current.predictionCutoff)}
              </span>
            </div>

            {current.errorMessage ? (
              <ErrorBanner
                error={new Error(current.errorMessage)}
                title={`Análisis fallido${current.errorCode ? ` (${current.errorCode})` : ''}`}
              />
            ) : null}

            {isActive ? (
              <p className="text-xs text-text-secondary" role="status">
                El worker está procesando el trabajo. Esta vista se actualiza automáticamente.
              </p>
            ) : null}

            {result ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={result.dataQuality.level} />
                  <ToneBadge tone="neutral">{result.modelVersion}</ToneBadge>
                  <span className="text-xs text-text-secondary">
                    Generado {formatDateTime(result.generatedAt)}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-[10px] border border-border bg-surface p-3">
                    <dt className="text-xs text-text-secondary">Local</dt>
                    <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.homeWin)}
                    </dd>
                  </div>
                  <div className="rounded-[10px] border border-border bg-surface p-3">
                    <dt className="text-xs text-text-secondary">Empate</dt>
                    <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.draw)}
                    </dd>
                  </div>
                  <div className="rounded-[10px] border border-border bg-surface p-3">
                    <dt className="text-xs text-text-secondary">Visitante</dt>
                    <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.awayWin)}
                    </dd>
                  </div>
                  <div className="rounded-[10px] border border-border bg-surface p-3">
                    <dt className="text-xs text-text-secondary">Goles esperados</dt>
                    <dd className="mt-1 font-mono text-lg font-medium tabular-nums text-text-primary">
                      {result.expectedGoals
                        ? `${formatDecimal(result.expectedGoals.home, 2)}–${formatDecimal(result.expectedGoals.away, 2)}`
                        : '—'}
                    </dd>
                  </div>
                </dl>

                {result.dataQuality.warnings.length > 0 ? (
                  <ul className="space-y-1 text-xs leading-relaxed text-text-secondary">
                    {result.dataQuality.warnings.map((warning) => (
                      <li key={warning} className="flex items-start gap-1.5">
                        <AlertTriangle
                          size={13}
                          strokeWidth={1.5}
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-warning"
                        />
                        {warning}
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  {current.predictionId ? (
                    <Link
                      href={`/predicciones?prediction=${current.predictionId}`}
                      className="btn btn-primary btn-sm"
                    >
                      <Activity size={14} strokeWidth={1.5} aria-hidden="true" />
                      Ver predicción completa
                    </Link>
                  ) : null}
                  <Link
                    href={`/analista-ia?analysis=${current.id}`}
                    className="btn btn-secondary btn-sm"
                  >
                    <BrainCircuit size={14} strokeWidth={1.5} aria-hidden="true" />
                    Explicar con IA
                  </Link>
                </div>
              </>
            ) : null}
          </div>
        ) : null
      ) : (
        <p className="inset px-3.5 py-3 text-xs leading-relaxed text-text-secondary">
          Este partido aún no tiene análisis. Pulsa «Ejecutar análisis» para lanzar el cálculo en
          segundo plano y guardar la predicción en SQLite.
        </p>
      )}
    </div>
  );
}

function FixtureDetailPanel({ fixtureId }: { fixtureId: string }) {
  const fixture = useFixture(fixtureId);
  const [localJobId, setLocalJobId] = useState<string | null>(null);

  if (fixture.isLoading) {
    return (
      <Panel>
        <LoadingBlock label="Cargando partido…" />
      </Panel>
    );
  }
  if (fixture.isError) {
    return (
      <Panel>
        <ErrorBanner
          error={fixture.error}
          onRetry={() => void fixture.refetch()}
          title="No se pudo cargar el partido"
        />
      </Panel>
    );
  }
  if (!fixture.data) return null;
  const data = fixture.data;
  const jobId = localJobId ?? data.latestAnalysisJobId ?? null;
  const hasScore =
    data.status === 'FINISHED' && data.homeScore !== null && data.awayScore !== null;

  return (
    <div className="space-y-6">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-text-secondary">
              {data.competition.name} · Temporada {data.season.label}
              {data.round
                ? ` · ${/^matchday/i.test(data.round) ? data.round : `Jornada ${data.round}`}`
                : ''}
            </p>
            <h2 className="mt-1.5 text-xl font-medium leading-snug tracking-[-0.01em] text-text-primary sm:text-2xl">
              {data.homeTeam.name} <span className="font-normal text-text-muted">vs</span>{' '}
              {data.awayTeam.name}
            </h2>
            <p className="mt-1.5 text-sm text-text-secondary">{formatDateTime(data.scheduledAt)}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <StatusBadge status={data.status} />
            {hasScore ? (
              <p className="font-mono text-2xl font-medium tabular-nums text-text-primary">
                {data.homeScore}–{data.awayScore}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-text-secondary">
          <span>
            Fuente: {data.source.providerName ?? 'No registrada'}
            {data.source.observedAt ? ` · observado ${formatDateTime(data.source.observedAt)}` : ''}
          </span>
          {data.source.sourceUrl ? (
            <a
              href={data.source.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="link inline-flex items-center gap-1"
            >
              Ver dato original
              <ExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : null}
          {data.latestPredictionId ? (
            <Link href={`/predicciones?prediction=${data.latestPredictionId}`} className="link">
              Última predicción guardada
            </Link>
          ) : null}
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <TeamFormCard form={data.homeForm} label="Forma previa como local" />
        <TeamFormCard form={data.awayForm} label="Forma previa como visitante" />
      </div>

      <Panel
        title="Datos faltantes y advertencias"
        description="Lo que el modelo no puede usar de este encuentro."
        compact
      >
        <ul className="space-y-1.5 text-xs leading-relaxed text-text-secondary">
          {data.missingData.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <AlertTriangle
                size={13}
                strokeWidth={1.5}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-warning"
              />
              {item}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title="Análisis y predicción"
        description="Ejecuta el motor estadístico sobre datos estrictamente previos al corte."
      >
        <AnalysisJobPanel
          fixture={data}
          jobId={jobId}
          onJobCreated={(job) => setLocalJobId(job.id)}
        />
      </Panel>

      <InfoNote>
        Las probabilidades mostradas son estimaciones del modelo. La explicación con IA, si está
        disponible Ollama, nunca modifica los valores matemáticos guardados.
      </InfoNote>
    </div>
  );
}

export function MatchCenterView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fixtureId = searchParams.get('fixture');
  const [listStatus, setListStatus] = useState<'upcoming' | 'all' | 'finished'>('upcoming');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const fixtures = useFixtures({
    page,
    pageSize: 10,
    order: listStatus === 'finished' ? 'desc' : 'asc',
    upcoming: listStatus === 'upcoming' ? true : undefined,
    status: listStatus === 'finished' ? 'FINISHED' : undefined,
    search: search || undefined,
  });

  function selectFixture(id: string) {
    router.replace(`/partidos?fixture=${encodeURIComponent(id)}`, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Partidos"
        description="Contexto del encuentro, forma previa local y visitante, datos faltantes, ejecución del análisis y acceso a la predicción."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className={`min-w-0 space-y-4 ${fixtureId ? 'order-last lg:order-none' : ''}`}>
          <Panel title="Seleccionar partido" compact>
            <form
              className="mb-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  size={15}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Buscar equipo…"
                  aria-label="Buscar partido por equipo"
                  className="input pl-9"
                />
              </div>
              <button type="submit" className="btn btn-secondary shrink-0">
                Buscar
              </button>
            </form>

            <div className="mb-3 grid grid-cols-3 gap-1 rounded-[10px] border border-border bg-background/50 p-1 text-xs">
              {(
                [
                  ['upcoming', 'Próximos'],
                  ['finished', 'Finalizados'],
                  ['all', 'Todos'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={listStatus === value}
                  onClick={() => {
                    setListStatus(value);
                    setPage(1);
                  }}
                  className={`h-8 rounded-[6px] px-2 font-medium transition-colors ${
                    listStatus === value
                      ? 'bg-surface-elevated text-text-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {fixtures.isLoading ? <LoadingBlock label="Cargando partidos…" /> : null}
            {fixtures.isError ? (
              <ErrorBanner
                error={fixtures.error}
                onRetry={() => void fixtures.refetch()}
                title="No se pudo cargar la lista"
              />
            ) : null}
            {fixtures.data && fixtures.data.items.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarDays}
                title="Sin partidos"
                description="Cambia el filtro o importa más datos desde el Centro de datos."
              />
            ) : null}
            {fixtures.data && fixtures.data.items.length > 0 ? (
              <div className="space-y-3">
                <ul className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                  {fixtures.data.items.map((fixture) => {
                    const active = fixtureId === fixture.id;
                    const hasScore =
                      fixture.status === 'FINISHED' &&
                      fixture.homeScore !== null &&
                      fixture.awayScore !== null;
                    return (
                      <li key={fixture.id}>
                        <button
                          type="button"
                          onClick={() => selectFixture(fixture.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`w-full rounded-[10px] border p-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-primary/40 bg-primary/8'
                              : 'border-transparent hover:bg-surface-elevated'
                          }`}
                        >
                          <span className="flex items-start justify-between gap-2">
                            <span className="block text-[13px] font-medium leading-snug text-text-primary">
                              {fixture.homeTeam.name}{' '}
                              <span className="font-normal text-text-muted">vs</span>{' '}
                              {fixture.awayTeam.name}
                            </span>
                            {hasScore ? (
                              <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-text-primary">
                                {fixture.homeScore}–{fixture.awayScore}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 block truncate text-text-secondary">
                            {fixture.competition.name} · {formatDateTime(fixture.scheduledAt)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <Pagination
                  page={fixtures.data.page}
                  pageSize={fixtures.data.pageSize}
                  total={fixtures.data.total}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </Panel>
        </div>

        <div className={`min-w-0 ${fixtureId ? 'order-first lg:order-none' : ''}`}>
          {fixtureId ? (
            <FixtureDetailPanel key={fixtureId} fixtureId={fixtureId} />
          ) : (
            <Panel>
              <EmptyState
                icon={Shield}
                title="Elige un partido"
                description="Selecciona un encuentro de la lista para ver su contexto, la forma previa de ambos equipos y ejecutar el análisis estadístico."
              />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
