'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarDays, Check, Globe2, Search, Trophy } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, LoadingBlock } from '@/components/ui/states';
import { StatusBadge } from '@/components/ui/status-badge';
import {
  COMPETITION_TYPE_OPTIONS,
  compareCompetitionsByCountryAndName,
  competitionTypeLabel,
  isTopDivisionLeague,
  sortCompetitionCountries,
} from '@/lib/competitions';
import { useCompetitions, useFixtures, useSeasons } from '@/lib/queries';
import { formatDateTime, formatNumber } from '@/lib/format';

export function ExplorerView() {
  const [country, setCountry] = useState('');
  const [type, setType] = useState('');
  const [selectedCompetitionIds, setSelectedCompetitionIds] = useState<string[]>([]);
  const [seasonId, setSeasonId] = useState('');
  const [status, setStatus] = useState('');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const competitions = useCompetitions({ pageSize: 100 });
  const allCompetitions = useMemo(
    () =>
      [...(competitions.data?.items ?? [])].sort(compareCompetitionsByCountryAndName),
    [competitions.data],
  );
  const countryGroups = useMemo(
    () =>
      sortCompetitionCountries(
        allCompetitions
          .map((competition) => competition.country)
          .filter((value): value is string => Boolean(value)),
      ),
    [allCompetitions],
  );
  const visibleCompetitions = useMemo(
    () =>
      allCompetitions.filter(
        (competition) =>
          (!country || competition.country === country) &&
          (!type || competition.type?.toUpperCase() === type),
      ),
    [allCompetitions, country, type],
  );
  const selectedSet = useMemo(
    () => new Set(selectedCompetitionIds),
    [selectedCompetitionIds],
  );
  const allVisibleSelected =
    selectedCompetitionIds.length === 0 ||
    (visibleCompetitions.length > 0 &&
      visibleCompetitions.every((competition) => selectedSet.has(competition.id)));
  const topLeagueIds = useMemo(
    () =>
      allCompetitions
        .filter((competition) => !country || competition.country === country)
        .filter(isTopDivisionLeague)
        .map((competition) => competition.id),
    [allCompetitions, country],
  );

  const competitionIdsParam =
    selectedCompetitionIds.length > 0 ? selectedCompetitionIds.join(',') : undefined;

  const seasons = useSeasons({
    pageSize: 200,
    country: country || undefined,
    type: type || undefined,
    competitionIds: competitionIdsParam,
  });
  const fixtures = useFixtures({
    page,
    pageSize: 15,
    country: country || undefined,
    type: type || undefined,
    competitionIds: competitionIdsParam,
    seasonId: seasonId || undefined,
    status: status || undefined,
    search: search || undefined,
    order,
  });

  function resetPage() {
    setPage(1);
  }

  function handleCountryChange(value: string) {
    setCountry(value);
    setSelectedCompetitionIds([]);
    setSeasonId('');
    resetPage();
  }

  function handleTypeChange(value: string) {
    setType(value);
    setSelectedCompetitionIds([]);
    setSeasonId('');
    resetPage();
  }

  function selectAllVisible() {
    setSelectedCompetitionIds([]);
    setSeasonId('');
    resetPage();
  }

  function selectOnlyTopLeagues() {
    setType('');
    setSelectedCompetitionIds(topLeagueIds);
    setSeasonId('');
    resetPage();
  }

  function toggleCompetition(id: string) {
    const visibleIds = visibleCompetitions.map((competition) => competition.id);
    if (visibleIds.length === 0) return;
    const baseIds = (allVisibleSelected ? visibleIds : selectedCompetitionIds).filter((value) =>
      visibleIds.includes(value),
    );
    const next = baseIds.includes(id)
      ? baseIds.filter((value) => value !== id)
      : [...baseIds, id];
    setSelectedCompetitionIds(next.length === visibleIds.length ? [] : next);
    setSeasonId('');
    resetPage();
  }

  const activeCompetitionCount = allVisibleSelected
    ? visibleCompetitions.length
    : selectedCompetitionIds.length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explorador de fútbol"
        description="Competiciones, temporadas y calendario de partidos importados. Filtra por país, tipo de competición o selecciona competiciones concretas y abre cualquier encuentro en Match Center."
      />

      <Panel
        title="Competiciones"
        description="Elige un país y un tipo, o marca las competiciones que quieras ver. «Solo la liga» deja únicamente la primera división."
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
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="explorer-country"
                  className="block text-[11px] text-text-secondary"
                >
                  País
                </label>
                <select
                  id="explorer-country"
                  value={country}
                  onChange={(event) => handleCountryChange(event.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
                >
                  <option value="">Todos los países</option>
                  <optgroup label="Países">
                    {countryGroups.domestic.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </optgroup>
                  {countryGroups.international.length > 0 ? (
                    <optgroup label="Organismos internacionales">
                      {countryGroups.international.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              </div>

              <div>
                <label htmlFor="explorer-type" className="block text-[11px] text-text-secondary">
                  Tipo
                </label>
                <select
                  id="explorer-type"
                  value={type}
                  onChange={(event) => handleTypeChange(event.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm text-text-primary"
                >
                  <option value="">Todos los tipos</option>
                  {COMPETITION_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={selectAllVisible}
                  aria-pressed={allVisibleSelected}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors ${
                    allVisibleSelected
                      ? 'border-primary/50 bg-primary/10 text-primary'
                      : 'border-border text-text-primary hover:bg-surface-elevated'
                  }`}
                >
                  Todas las competiciones
                </button>
                <button
                  type="button"
                  onClick={selectOnlyTopLeagues}
                  disabled={topLeagueIds.length === 0}
                  aria-pressed={
                    selectedCompetitionIds.length > 0 &&
                    topLeagueIds.length === selectedCompetitionIds.length &&
                    topLeagueIds.every((id) => selectedSet.has(id))
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-text-primary transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Globe2 size={13} strokeWidth={1.5} aria-hidden="true" />
                  {country ? 'Solo la liga' : 'Solo primeras divisiones'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <p>
                <span className="font-medium text-text-primary">
                  {formatNumber(activeCompetitionCount)}
                </span>{' '}
                de {formatNumber(visibleCompetitions.length)} competiciones visibles
                {country ? ` · ${country}` : ''}
                {type ? ` · ${competitionTypeLabel(type)}` : ''}
              </p>
              {selectedCompetitionIds.length > 0 ? (
                <button
                  type="button"
                  onClick={selectAllVisible}
                  className="text-primary hover:underline"
                >
                  Quitar selección manual
                </button>
              ) : null}
            </div>

            {visibleCompetitions.length === 0 ? (
              <EmptyState
                compact
                icon={Trophy}
                title="Sin competiciones con estos filtros"
                description="Prueba con otro país o tipo de competición. También puedes volver a «Todas las competiciones»."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleCompetitions.map((competition) => {
                  const active = allVisibleSelected || selectedSet.has(competition.id);
                  return (
                    <button
                      key={competition.id}
                      type="button"
                      onClick={() => toggleCompetition(competition.id)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        active
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border bg-background/40 hover:bg-surface-elevated'
                      }`}
                      aria-pressed={active}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-text-primary">
                          {competition.name}
                        </span>
                        <span
                          className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
                            active
                              ? 'border-primary bg-primary text-background'
                              : 'border-border text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <Check size={11} strokeWidth={2.5} />
                        </span>
                      </span>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {competition.country ?? 'Sin país'} ·{' '}
                        {competitionTypeLabel(competition.type)}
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
            )}
          </div>
        ) : null}
      </Panel>

      <Panel
        title="Calendario y resultados"
        description="Filtra por competición, temporada, estado o texto libre."
      >
        <form
          className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSearch(searchInput.trim());
            resetPage();
          }}
        >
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
            description="Prueba a limpiar la búsqueda o seleccionar otro país, tipo, competición o temporada."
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
                        <span className="block text-[11px]">
                          {fixture.competition.country ?? 'Sin país'} ·{' '}
                          {competitionTypeLabel(fixture.competition.type)} · {fixture.season.label}
                        </span>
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
