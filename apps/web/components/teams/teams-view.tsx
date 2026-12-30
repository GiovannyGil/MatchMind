'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Shield, Users } from 'lucide-react';
import type { FormMatch, TeamFormSummary } from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, FormChip, LoadingBlock } from '@/components/ui/states';
import { StatusBadge } from '@/components/ui/status-badge';
import { useTeam, useTeams } from '@/lib/queries';
import { formatDateTime, formatDecimal, formatNumber } from '@/lib/format';

function TeamFormPanel({ form, label }: { form: TeamFormSummary; label: string }) {
  return (
    <div className="inset p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs text-text-muted">{label}</p>
          <p className="mt-0.5 text-sm font-medium text-text-primary">
            {form.wins}G · {form.draws}E · {form.losses}P
          </p>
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
      {form.matches.length > 0 ? (
        <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
          {form.matches.map((match: FormMatch) => (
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
      ) : (
        <p className="mt-3 border-t border-border pt-3 text-xs text-text-secondary">
          Sin partidos previos en esta condición.
        </p>
      )}
    </div>
  );
}

function TeamDetailPanel({ teamId }: { teamId: string }) {
  const team = useTeam(teamId);

  if (team.isLoading) {
    return (
      <Panel>
        <LoadingBlock label="Cargando equipo…" />
      </Panel>
    );
  }
  if (team.isError) {
    return (
      <Panel>
        <ErrorBanner
          error={team.error}
          onRetry={() => void team.refetch()}
          title="No se pudo cargar el equipo"
        />
      </Panel>
    );
  }
  if (!team.data) return null;
  const data = team.data;

  return (
    <div className="space-y-6">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-text-secondary">{data.country ?? 'Sin país'}</p>
            <h2 className="mt-1 text-xl font-medium tracking-[-0.01em] text-text-primary sm:text-2xl">
              {data.name}
            </h2>
            <p className="mt-1.5 text-xs text-text-secondary">
              {formatNumber(data.fixturesCount)} partidos registrados en la base local
            </p>
          </div>
          <Link href="/explorador" className="btn btn-secondary btn-sm shrink-0">
            Ver calendario
          </Link>
        </div>
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2">
        <TeamFormPanel form={data.homeForm} label="Forma reciente como local" />
        <TeamFormPanel form={data.awayForm} label="Forma reciente como visitante" />
      </div>

      <Panel title="Partidos recientes" description="Últimos encuentros registrados para este equipo.">
        {data.recentFixtures.length === 0 ? (
          <EmptyState
            compact
            icon={Shield}
            title="Sin partidos registrados"
            description="Este equipo todavía no tiene encuentros asociados en la base local."
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.recentFixtures.map((fixture) => (
              <li key={fixture.id}>
                <Link
                  href={`/partidos?fixture=${fixture.id}`}
                  className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-[10px] px-2 py-3 text-xs transition-colors hover:bg-surface-elevated"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-text-primary">
                      {fixture.homeTeam.name} <span className="font-normal text-text-muted">vs</span>{' '}
                      {fixture.awayTeam.name}
                    </span>
                    <span className="mt-1 block text-text-secondary">
                      {fixture.competition.name} · {fixture.season.label} ·{' '}
                      {formatDateTime(fixture.scheduledAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {fixture.status === 'FINISHED' &&
                    fixture.homeScore !== null &&
                    fixture.awayScore !== null ? (
                      <span className="font-mono text-sm font-medium tabular-nums text-text-primary">
                        {fixture.homeScore}–{fixture.awayScore}
                      </span>
                    ) : (
                      <StatusBadge status={fixture.status} />
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export function TeamsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('team');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const teams = useTeams({ page, pageSize: 20, search: search || undefined });

  function selectTeam(id: string) {
    router.replace(`/equipos?team=${encodeURIComponent(id)}`, { scroll: false });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Equipos"
        description="Forma reciente como local y visitante, goles a favor y en contra, puntos por partido y últimos encuentros."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className={`min-w-0 ${selectedId ? 'order-last lg:order-none' : ''}`}>
          <Panel title="Equipos importados" compact>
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
                  aria-label="Buscar equipo"
                  className="input pl-9"
                />
              </div>
              <button type="submit" className="btn btn-secondary shrink-0">
                Buscar
              </button>
            </form>

            {teams.isLoading ? <LoadingBlock label="Cargando equipos…" /> : null}
            {teams.isError ? (
              <ErrorBanner
                error={teams.error}
                onRetry={() => void teams.refetch()}
                title="No se pudieron cargar los equipos"
              />
            ) : null}
            {teams.data && teams.data.items.length === 0 ? (
              <EmptyState
                compact
                icon={Users}
                title="Sin equipos"
                description="Importa datos desde el Centro de datos para poblar los equipos."
              />
            ) : null}
            {teams.data && teams.data.items.length > 0 ? (
              <div className="space-y-3">
                <ul className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                  {teams.data.items.map((team) => {
                    const active = selectedId === team.id;
                    return (
                      <li key={team.id}>
                        <button
                          type="button"
                          onClick={() => selectTeam(team.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`w-full rounded-[10px] border p-2.5 text-left text-xs transition-colors ${
                            active
                              ? 'border-primary/40 bg-primary/8'
                              : 'border-transparent hover:bg-surface-elevated'
                          }`}
                        >
                          <span className="block text-[13px] font-medium text-text-primary">
                            {team.name}
                          </span>
                          <span className="mt-1 block text-text-secondary">
                            {team.country ?? 'Sin país'} · {formatNumber(team.fixturesCount ?? 0)}{' '}
                            partidos
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <Pagination
                  page={teams.data.page}
                  pageSize={teams.data.pageSize}
                  total={teams.data.total}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </Panel>
        </div>

        <div className={`min-w-0 ${selectedId ? 'order-first lg:order-none' : ''}`}>
          {selectedId ? (
            <TeamDetailPanel key={selectedId} teamId={selectedId} />
          ) : (
            <Panel>
              <EmptyState
                icon={Shield}
                title="Elige un equipo"
                description="Selecciona un equipo de la lista para ver su forma reciente como local y visitante y sus últimos partidos."
              />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
