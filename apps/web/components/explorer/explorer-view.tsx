'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CalendarDays, Search, Trophy } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, LoadingBlock } from '@/components/ui/states';
import { StatusBadge } from '@/components/ui/status-badge';
import { useCompetitions, useFixtures, useSeasons } from '@/lib/queries';
import { formatDateTime, formatNumber } from '@/lib/format';

export function ExplorerView() {
  const [competitionId, setCompetitionId] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [status, setStatus] = useState('');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const competitions = useCompetitions({ pageSize: 50 });
  const seasons = useSeasons({ competitionId: competitionId || undefined, pageSize: 100 });
  const fixtures = useFixtures({
    page,
    pageSize: 15,
    competitionId: competitionId || undefined,
    seasonId: seasonId || undefined,
    status: status || undefined,
    search: search || undefined,
    order,
  });

  function resetPage() {
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explorador de fútbol"
        description="Competiciones, temporadas y calendario de partidos importados. Selecciona un equipo o encuentro para abrirlo en Match Center."
      />

      <Panel
        title="Competiciones"
        description="Haz clic en una competición para filtrar el calendario."
      >
        {competitions.isLoading ? <LoadingBlock label="Cargando competiciones…" /> : null}
        {competitions.isError ? (
          <ErrorBanner
            error={competitions.error}
            onRetry={() => void competitions.refetch()}
            title="No se pudieron cargar las competiciones"
          />
        ) : null}
        {competitions.data && competitions.data.items.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Sin competiciones importadas"
            description="Ve al Centro de datos y lanza una importación real para empezar a explorar."
            action={
              <Link
                href="/centro-datos"
                className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-sm font-medium text-background transition-colors hover:bg-primary-hover"
              >
                Ir al Centro de datos
              </Link>
            }
          />
        ) : null}
        {competitions.data && competitions.data.items.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {competitions.data.items.map((competition) => {
              const active = competitionId === competition.id;
              return (
                <button
                  key={competition.id}
                  type="button"
                  onClick={() => {
                    setCompetitionId(active ? '' : competition.id);
                    setSeasonId('');
                    resetPage();
                  }}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border bg-background/40 hover:bg-surface-elevated'
                  }`}
                  aria-pressed={active}
                >
                  <p className="text-sm font-medium text-text-primary">{competition.name}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">
                    {competition.country ?? 'Sin país'}
                    {competition.externalIds && competition.externalIds.length > 0
                      ? ` · ${competition.externalIds.join(', ')}`
                      : ''}
                  </p>
                  <p className="mt-3 text-xs tabular-nums text-text-secondary">
                    {formatNumber(competition.seasonsCount ?? 0)} temporadas ·{' '}
                    {formatNumber(competition.fixturesCount ?? 0)} partidos
                  </p>
                </button>
              );
            })}
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Calendario y resultados"
        description="Filtra por competición, temporada, estado o texto libre."
      >
        <form
          className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(searchInput.trim());
            resetPage();
          }}
        >
          <div>
            <label htmlFor="explorer-competition" className="block text-[11px] text-text-secondary">
              Competición
            </label>
            <select
              id="explorer-competition"
              value={competitionId}
              onChange={(event) => {
                setCompetitionId(event.target.value);
                setSeasonId('');
                resetPage();
              }}
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
            >
              <option value="">Todas</option>
              {competitions.data?.items.map((competition) => (
                <option key={competition.id} value={competition.id}>
                  {competition.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="explorer-season" className="block text-[11px] text-text-secondary">
              Temporada
            </label>
            <select
              id="explorer-season"
              value={seasonId}
              onChange={(event) => {
                setSeasonId(event.target.value);
                resetPage();
              }}
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
            >
              <option value="">Todas</option>
              {seasons.data?.items.map((season) => (
                <option key={season.id} value={season.id}>
                  {season.competition ? `${season.competition.name} · ` : ''}
                  {season.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="explorer-status" className="block text-[11px] text-text-secondary">
              Estado
            </label>
            <select
              id="explorer-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                resetPage();
              }}
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
            >
              <option value="">Todos</option>
              <option value="SCHEDULED">Programados</option>
              <option value="FINISHED">Finalizados</option>
            </select>
          </div>

          <div>
            <label htmlFor="explorer-search" className="block text-[11px] text-text-secondary">
              Buscar equipo
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="explorer-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Arsenal, Liverpool…"
                className="h-9 min-w-0 flex-1 rounded-md border border-border bg-background px-2.5 text-sm text-text-primary placeholder:text-text-secondary/70"
              />
              <button
                type="submit"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border text-text-primary transition-colors hover:bg-surface-elevated"
                aria-label="Buscar"
              >
                <Search size={15} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="explorer-order" className="block text-[11px] text-text-secondary">
              Orden por fecha
            </label>
            <select
              id="explorer-order"
              value={order}
              onChange={(event) => {
                setOrder(event.target.value as 'asc' | 'desc');
                resetPage();
              }}
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
            >
              <option value="desc">Más recientes primero</option>
              <option value="asc">Más antiguos primero</option>
            </select>
          </div>
        </form>

        {fixtures.isLoading ? <LoadingBlock label="Cargando partidos…" /> : null}
        {fixtures.isError ? (
          <ErrorBanner
            error={fixtures.error}
            onRetry={() => void fixtures.refetch()}
            title="No se pudo cargar el calendario"
          />
        ) : null}
        {fixtures.data && fixtures.data.items.length === 0 ? (
          <EmptyState
            compact
            icon={CalendarDays}
            title="Sin partidos con estos filtros"
            description="Prueba a limpiar la búsqueda o seleccionar otra competición o temporada."
          />
        ) : null}
        {fixtures.data && fixtures.data.items.length > 0 ? (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-text-secondary">
                    <th className="py-2 pr-3 font-medium">Fecha</th>
                    <th className="py-2 pr-3 font-medium">Competición</th>
                    <th className="py-2 pr-3 font-medium">Partido</th>
                    <th className="py-2 pr-3 text-center font-medium">Marcador</th>
                    <th className="py-2 pr-3 font-medium">Estado</th>
                    <th className="py-2 pl-2 text-right font-medium">Predicción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {fixtures.data.items.map((fixture) => (
                    <tr key={fixture.id} className="hover:bg-surface-elevated/30">
                      <td className="whitespace-nowrap py-2.5 pr-3 text-xs tabular-nums text-text-secondary">
                        {formatDateTime(fixture.scheduledAt)}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-text-secondary">
                        {fixture.competition.name}
                        <span className="block text-[11px]">{fixture.season.label}</span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Link
                          href={`/partidos?fixture=${fixture.id}`}
                          className="text-text-primary hover:text-primary"
                        >
                          {fixture.homeTeam.name}{' '}
                          <span className="text-text-secondary">vs</span> {fixture.awayTeam.name}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-center text-xs tabular-nums text-text-primary">
                        {fixture.status === 'FINISHED' &&
                        fixture.homeScore !== null &&
                        fixture.awayScore !== null
                          ? `${fixture.homeScore} – ${fixture.awayScore}`
                          : '—'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge status={fixture.status} />
                      </td>
                      <td className="py-2.5 pl-2 text-right">
                        {fixture.latestPredictionId ? (
                          <Link
                            href={`/predicciones?prediction=${fixture.latestPredictionId}`}
                            className="text-xs text-primary hover:underline"
                          >
                            Ver predicción
                          </Link>
                        ) : (
                          <span className="text-xs text-text-secondary">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
  );
}
