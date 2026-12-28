'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, Shield, Users } from 'lucide-react';
import type { FormMatch, TeamFormSummary } from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, FormChip, LoadingBlock } from '@/components/ui/states';
import { useTeam, useTeams } from '@/lib/queries';
import { formatDateTime, formatDecimal, formatNumber } from '@/lib/format';

function TeamFormPanel({ form, label }: { form: TeamFormSummary; label: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] text-text-secondary">{label}</p>
          <p className="mt-0.5 text-sm font-medium text-text-primary">
            {form.wins}G · {form.draws}E · {form.losses}P
          </p>
        </div>
        <div className="flex gap-1">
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
      {form.matches.length > 0 ? (
        <ul className="mt-3 space-y-1.5 border-t border-border pt-3">
          {form.matches.map((match: FormMatch) => (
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
          <div>
            <p className="text-xs text-text-secondary">{data.country ?? 'Sin país'}</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-text-primary">
              {data.name}
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              {formatNumber(data.fixturesCount)} partidos registrados en la base local
            </p>
          </div>
          <Link
            href={`/explorador`}
            className="text-xs text-primary hover:underline"
          >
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
          <p className="text-xs text-text-secondary">Sin partidos registrados.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recentFixtures.map((fixture) => (
              <li key={fixture.id}>
                <Link
                  href={`/partidos?fixture=${fixture.id}`}
                  className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-md px-2 py-2.5 text-xs transition-colors hover:bg-surface-elevated"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-text-primary">
                      {fixture.homeTeam.name} vs {fixture.awayTeam.name}
                    </span>
                    <span className="mt-0.5 block text-text-secondary">
                      {fixture.competition.name} · {fixture.season.label} ·{' '}
                      {formatDateTime(fixture.scheduledAt)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-text-primary">
                    {fixture.status === 'FINISHED' &&
                    fixture.homeScore !== null &&
                    fixture.awayScore !== null
                      ? `${fixture.homeScore} – ${fixture.awayScore}`
                      : fixture.status === 'SCHEDULED'
                        ? 'Programado'
                        : '—'}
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
    <div className="space-y-6">
      <PageHeader
        title="Equipos"
        description="Team Intelligence: forma reciente como local y visitante, goles a favor y en contra, puntos por partido y últimos encuentros."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Panel title="Equipos importados">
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
              aria-label="Buscar equipo"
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
            <div className="space-y-2">
              <ul className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                {teams.data.items.map((team) => {
                  const active = selectedId === team.id;
                  return (
                    <li key={team.id}>
                      <button
                        type="button"
                        onClick={() => selectTeam(team.id)}
                        aria-current={active ? 'true' : undefined}
                        className={`w-full rounded-md border p-2.5 text-left text-xs transition-colors ${
                          active
                            ? 'border-primary/50 bg-primary/5'
                            : 'border-transparent hover:bg-surface-elevated'
                        }`}
                      >
                        <span className="block font-medium text-text-primary">{team.name}</span>
                        <span className="mt-0.5 block text-text-secondary">
                          {team.country ?? 'Sin país'} · {formatNumber(team.fixturesCount ?? 0)} partidos
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-between gap-2 pt-1 text-xs text-text-secondary">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded border border-border px-2 py-1 text-text-primary disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="tabular-nums">
                  {teams.data.page}/{Math.max(1, Math.ceil(teams.data.total / teams.data.pageSize))}
                </span>
                <button
                  type="button"
                  disabled={teams.data.page * teams.data.pageSize >= teams.data.total}
                  onClick={() => setPage((value) => value + 1)}
                  className="rounded border border-border px-2 py-1 text-text-primary disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          ) : null}
        </Panel>

        <div className="min-w-0">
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
