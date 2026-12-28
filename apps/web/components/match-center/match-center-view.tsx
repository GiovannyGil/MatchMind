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
      <p className="text-xs text-text-secondary">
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
              className="truncate text-text-primary hover:text-primary"
            >
              {match.venue === 'home' ? 'vs' : '@'} {match.opponentName}
            </Link>
          </span>
          <span className="shrink-0 tabular-nums text-text-secondary">
            {match.homeScore}–{match.awayScore}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TeamFormCard({ form, label }: { form: TeamFormSummary; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] text-text-secondary">{label}</p>
          <p className="mt-0.5 text-sm font-medium text-text-primary">{form.teamName}</p>
        </div>
        <div className="flex gap-1" aria-label={`${form.wins} victorias, ${form.draws} empates, ${form.losses} derrotas`}>
          {form.matches.map((match) => (
            <FormChip key={match.fixtureId} result={match.result} />
          ))}
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-text-secondary">Goles a favor</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-text-primary">
            {formatDecimal(form.avgGoalsFor, 2)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">En contra</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-text-primary">
            {formatDecimal(form.avgGoalsAgainst, 2)}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">Puntos/partido</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-text-primary">
            {formatDecimal(form.pointsPerMatch, 2)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-[11px] text-text-secondary">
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-text-primary">Motor estadístico</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
            Modelo Poisson con ventanas ponderadas por recencia, ajuste a medias de la liga y
            simulación Monte Carlo reproducible. La fecha de corte por defecto es el inicio del
            partido o el instante actual (lo que ocurra primero).
          </p>
        </div>
        <button
          type="button"
          onClick={() => createJob.mutate(fixture.id)}
          disabled={createJob.isPending || isActive}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-background transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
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
        <ErrorBanner
          error={submitError}
          title="No se pudo solicitar el análisis"
        />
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
          <div className="space-y-4 rounded-lg border border-border bg-background/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={current.status} />
                <span className="font-mono text-xs text-text-secondary">{current.id}</span>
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
                  <div className="rounded-md border border-border bg-surface p-3">
                    <dt className="text-[11px] text-text-secondary">Local</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.homeWin)}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-3">
                    <dt className="text-[11px] text-text-secondary">Empate</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.draw)}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-3">
                    <dt className="text-[11px] text-text-secondary">Visitante</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      {formatPercent(result.probabilities.awayWin)}
                    </dd>
                  </div>
                  <div className="rounded-md border border-border bg-surface p-3">
                    <dt className="text-[11px] text-text-secondary">Goles esperados</dt>
                    <dd className="mt-0.5 text-lg font-semibold tabular-nums text-text-primary">
                      {result.expectedGoals
                        ? `${formatDecimal(result.expectedGoals.home, 2)} – ${formatDecimal(result.expectedGoals.away, 2)}`
                        : '—'}
                    </dd>
                  </div>
                </dl>

                {result.dataQuality.warnings.length > 0 ? (
                  <ul className="space-y-1 text-xs text-text-secondary">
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

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {current.predictionId ? (
                    <Link
                      href={`/predicciones?prediction=${current.predictionId}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 font-medium text-background transition-colors hover:bg-primary-hover"
                    >
                      <Activity size={14} strokeWidth={1.5} aria-hidden="true" />
                      Ver predicción completa
                    </Link>
                  ) : null}
                  <Link
                    href={`/analista-ia?analysis=${current.id}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-text-primary transition-colors hover:bg-surface-elevated"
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
        <p className="rounded-lg border border-border bg-background/40 p-3 text-xs text-text-secondary">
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
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-text-secondary">
              {data.competition.name} · Temporada {data.season.label}
              {data.round ? ` · Jornada ${data.round}` : ''}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-text-primary">
              {data.homeTeam.name}{' '}
              <span className="text-text-secondary">vs</span> {data.awayTeam.name}
            </h2>
            <p className="mt-1 text-sm text-text-secondary">{formatDateTime(data.scheduledAt)}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={data.status} />
            {hasScore ? (
              <p className="text-2xl font-semibold tabular-nums text-text-primary">
                {data.homeScore} – {data.awayScore}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-text-secondary">
          <span>
            Fuente: {data.source.providerName ?? 'No registrada'}
            {data.source.observedAt ? ` · observado ${formatDateTime(data.source.observedAt)}` : ''}
          </span>
          {data.source.sourceUrl ? (
            <a
              href={data.source.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              Ver dato original
              <ExternalLink size={12} strokeWidth={1.5} aria-hidden="true" />
            </a>
          ) : null}
          {data.latestPredictionId ? (
            <Link
              href={`/predicciones?prediction=${data.latestPredictionId}`}
              className="text-primary hover:underline"
            >
              Última predicción guardada
            </Link>
          ) : null}
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <TeamFormCard form={data.homeForm} label="Forma previa como local" />
        <TeamFormCard form={data.awayForm} label="Forma previa como visitante" />
      </div>

      <Panel title="Datos faltantes y advertencias" description="Lo que el modelo no puede usar de este encuentro.">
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

      <Panel title="Análisis y predicción" description="Ejecuta el motor estadístico sobre datos estrictamente previos al corte.">
        <AnalysisJobPanel
          fixture={data}
          jobId={jobId}
          onJobCreated={(job) => setLocalJobId(job.id)}
        />
      </Panel>

      <InfoNote>
        Las probabilidades mostradas son estimaciones del modelo. La explicación con IA (si está
        disponible Ollama) nunca modifica los valores matemáticos guardados.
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
    <div className="space-y-6">
      <PageHeader
        title="Match Center"
        description="Contexto del encuentro, forma previa local y visitante, datos faltantes, ejecución del análisis y acceso a la predicción."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Panel title="Seleccionar partido">
            <form
              className="mb-3 flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
                setPage(1);
              }}
            >
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Buscar equipo…"
                aria-label="Buscar partido por equipo"
                className="h-9 min-w-0 flex-1 rounded-md border border-border bg-background px-2.5 text-sm text-text-primary placeholder:text-text-secondary/70"
              />
              <button
                type="submit"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-text-primary transition-colors hover:bg-surface-elevated"
                aria-label="Buscar"
              >
                <Search size={15} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </form>

            <div className="mb-3 flex gap-1 rounded-md border border-border p-1 text-xs">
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
                  onClick={() => {
                    setListStatus(value);
                    setPage(1);
                  }}
                  className={`flex-1 rounded px-2 py-1.5 transition-colors ${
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
              <div className="space-y-2">
                <ul className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                  {fixtures.data.items.map((fixture) => {
                    const active = fixtureId === fixture.id;
                    return (
                      <li key={fixture.id}>
                        <button
                          type="button"
                          onClick={() => selectFixture(fixture.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`w-full rounded-md border p-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-primary/50 bg-primary/5'
                              : 'border-transparent hover:bg-surface-elevated'
                          }`}
                        >
                          <span className="block font-medium text-text-primary">
                            {fixture.homeTeam.name} vs {fixture.awayTeam.name}
                          </span>
                          <span className="mt-0.5 block text-text-secondary">
                            {formatDateTime(fixture.scheduledAt)}
                            {fixture.status === 'FINISHED' &&
                            fixture.homeScore !== null &&
                            fixture.awayScore !== null
                              ? ` · ${fixture.homeScore}–${fixture.awayScore}`
                              : ''}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    className="rounded border border-border px-2 py-1 text-text-primary disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <span className="tabular-nums">
                    {fixtures.data.page}/{Math.max(1, Math.ceil(fixtures.data.total / fixtures.data.pageSize))}
                  </span>
                  <button
                    type="button"
                    disabled={fixtures.data.page * fixtures.data.pageSize >= fixtures.data.total}
                    onClick={() => setPage((value) => value + 1)}
                    className="rounded border border-border px-2 py-1 text-text-primary disabled:opacity-40"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            ) : null}
          </Panel>
        </div>

        <div className="min-w-0">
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
