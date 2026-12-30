'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, Globe2, Search, Trophy, X } from 'lucide-react';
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
import { formatDate, formatDateTime, formatNumber, formatTime } from '@/lib/format';

interface ActiveFilter {
  key: string;
  label: string;
  onRemove: () => void;
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-border bg-surface-elevated px-2.5 text-xs text-text-primary transition-colors hover:border-border-strong hover:bg-surface-hover"
      aria-label={`Quitar filtro ${label}`}
    >
      {label}
      <X size={12} strokeWidth={1.5} aria-hidden="true" className="text-text-muted" />
    </button>
  );
}

export function ExplorerView() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search')?.trim() ?? '';
  const [country, setCountry] = useState('');
  const [type, setType] = useState('');
  const [selectedCompetitionIds, setSelectedCompetitionIds] = useState<string[]>([]);
  const [seasonId, setSeasonId] = useState('');
  const [status, setStatus] = useState('');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);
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

  const seasonItems = seasons.data?.items ?? [];
  const selectedSeason = seasonItems.find((season) => season.id === seasonId) ?? null;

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

  function clearAllFilters() {
    setCountry('');
    setType('');
    setSelectedCompetitionIds([]);
    setSeasonId('');
    setStatus('');
    setOrder('desc');
    setSearchInput('');
    setSearch('');
    resetPage();
  }

  const activeCompetitionCount = allVisibleSelected
    ? visibleCompetitions.length
    : selectedCompetitionIds.length;
  const hasAnyFilter =
    Boolean(country || type || selectedCompetitionIds.length > 0 || seasonId || status || search);

  const activeFilters: ActiveFilter[] = [];
  if (country) {
    activeFilters.push({
      key: 'country',
      label: country,
      onRemove: () => handleCountryChange(''),
    });
  }
  if (type) {
    activeFilters.push({
      key: 'type',
      label: competitionTypeLabel(type),
      onRemove: () => handleTypeChange(''),
    });
  }
  if (selectedCompetitionIds.length > 0) {
    activeFilters.push({
      key: 'competitions',
      label: `${selectedCompetitionIds.length} competiciones seleccionadas`,
      onRemove: selectAllVisible,
    });
  }
  if (seasonId) {
    activeFilters.push({
      key: 'season',
      label: selectedSeason
        ? `${selectedSeason.competition?.name ?? 'Temporada'} · ${selectedSeason.label}`
        : 'Temporada',
      onRemove: () => {
        setSeasonId('');
        resetPage();
      },
    });
  }
  if (status) {
    activeFilters.push({
      key: 'status',
      label: status === 'FINISHED' ? 'Finalizados' : status === 'SCHEDULED' ? 'Programados' : status,
      onRemove: () => {
        setStatus('');
        resetPage();
      },
    });
  }
  if (search) {
    activeFilters.push({
      key: 'search',
      label: `«${search}»`,
      onRemove: () => {
        setSearch('');
        setSearchInput('');
        resetPage();
      },
    });
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Explorador de fútbol"
        description="Competiciones, temporadas y calendario de partidos importados. Acota por país, tipo o competiciones concretas y abre cualquier encuentro en Partidos."
      />

      <div className="grid gap-6 xl:grid-cols-[296px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-4">
          <Panel
            title="Filtros de competición"
            description="Sin selección manual se muestran todas las competiciones visibles."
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
                  <Link href="/centro-datos" className="btn btn-primary btn-sm">
                    Ir al Centro de datos
                  </Link>
                }
              />
            ) : null}
            {competitions.data && competitions.data.items.length > 0 ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="explorer-country" className="label">
                    País
                  </label>
                  <select
                    id="explorer-country"
                    value={country}
                    onChange={(event) => handleCountryChange(event.target.value)}
                    className="select"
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
                  <label htmlFor="explorer-type" className="label">
                    Tipo
                  </label>
                  <select
                    id="explorer-type"
                    value={type}
                    onChange={(event) => handleTypeChange(event.target.value)}
                    className="select"
                  >
                    <option value="">Todos los tipos</option>
                    {COMPETITION_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={selectAllVisible}
                    aria-pressed={allVisibleSelected}
                    className={`btn btn-sm ${
                      allVisibleSelected
                        ? 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15'
                        : 'btn-secondary'
                    }`}
                  >
                    Todas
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
                    className="btn btn-secondary btn-sm"
                  >
                    <Globe2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    {country ? 'Solo la liga' : 'Primeras divisiones'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-text-secondary">
                  <p className="tabular-nums">
                    <span className="text-text-primary">{activeCompetitionCount}</span> de{' '}
                    {visibleCompetitions.length} visibles
                  </p>
                  {selectedCompetitionIds.length > 0 ? (
                    <button
                      type="button"
                      onClick={selectAllVisible}
                      className="link text-xs"
                    >
                      Quitar selección
                    </button>
                  ) : null}
                </div>

                {visibleCompetitions.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Trophy}
                    title="Sin competiciones con estos filtros"
                    description="Prueba con otro país o tipo de competición."
                  />
                ) : (
                  <div className="max-h-[340px] overflow-y-auto rounded-[10px] border border-border bg-background/50">
                    <ul className="divide-y divide-border/70">
                      {visibleCompetitions.map((competition) => {
                        const active = allVisibleSelected || selectedSet.has(competition.id);
                        return (
                          <li key={competition.id}>
                            <label
                              className={`flex cursor-pointer items-start gap-2.5 px-3 py-2.5 transition-colors ${
                                active && !allVisibleSelected
                                  ? 'bg-surface-elevated/70'
                                  : 'hover:bg-surface-elevated/40'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={active}
                                onChange={() => toggleCompetition(competition.id)}
                                className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
                              />
                              <span className="min-w-0">
                                <span className="block text-[13px] font-medium leading-snug text-text-primary">
                                  {competition.name}
                                </span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-text-secondary">
                                  {competition.country ?? 'Sin país'} ·{' '}
                                  {competitionTypeLabel(competition.type)} ·{' '}
                                  {formatNumber(competition.seasonsCount ?? 0)} temp. ·{' '}
                                  {formatNumber(competition.fixturesCount ?? 0)} partidos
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
            ) : null}
          </Panel>

          <p className="px-1 text-xs leading-relaxed text-text-muted">
            ¿Faltan temporadas o competiciones? Revisa la cobertura en el{' '}
            <Link href="/centro-datos" className="link">
              Centro de datos
            </Link>
          </p>
        </aside>

        <div className="min-w-0 space-y-6">
          <Panel
            title="Calendario y resultados"
            description="Filtra por temporada, estado o texto libre. Selecciona un encuentro para abrirlo en Partidos."
            actions={
              fixtures.data ? (
                <span className="font-mono text-xs tabular-nums text-text-muted">
                  {fixtures.isFetching ? 'Actualizando… · ' : ''}
                  {formatNumber(fixtures.data.total)} partidos
                </span>
              ) : null
            }
          >
            <form
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              onSubmit={(event) => {
                event.preventDefault();
                setSearch(searchInput.trim());
                resetPage();
              }}
            >
              <div>
                <label htmlFor="explorer-season" className="label">
                  Temporada
                </label>
                <select
                  id="explorer-season"
                  value={seasonId}
                  onChange={(event) => {
                    setSeasonId(event.target.value);
                    resetPage();
                  }}
                  className="select"
                >
                  <option value="">Todas las temporadas</option>
                  {seasonItems.map((season) => (
                    <option key={season.id} value={season.id}>
                      {season.competition ? `${season.competition.name} · ` : ''}
                      {season.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="explorer-status" className="label">
                  Estado
                </label>
                <select
                  id="explorer-status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    resetPage();
                  }}
                  className="select"
                >
                  <option value="">Todos</option>
                  <option value="SCHEDULED">Programados</option>
                  <option value="FINISHED">Finalizados</option>
                </select>
              </div>

              <div>
                <label htmlFor="explorer-order" className="label">
                  Orden por fecha
                </label>
                <select
                  id="explorer-order"
                  value={order}
                  onChange={(event) => {
                    setOrder(event.target.value as 'asc' | 'desc');
                    resetPage();
                  }}
                  className="select"
                >
                  <option value="desc">Más recientes primero</option>
                  <option value="asc">Más antiguos primero</option>
                </select>
              </div>

              <div>
                <label htmlFor="explorer-search" className="label">
                  Buscar equipo
                </label>
                <div className="flex gap-2">
                  <div className="relative min-w-0 flex-1">
                    <Search
                      size={15}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted"
                    />
                    <input
                      id="explorer-search"
                      type="search"
                      value={searchInput}
                      onChange={(event) => setSearchInput(event.target.value)}
                      placeholder="Arsenal, Liverpool…"
                      className="input pl-9"
                    />
                  </div>
                  <button type="submit" className="btn btn-secondary shrink-0">
                    Buscar
                  </button>
                </div>
              </div>
            </form>

            {activeFilters.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <span className="text-xs text-text-muted">Filtros activos</span>
                {activeFilters.map((filter) => (
                  <FilterChip
                    key={filter.key}
                    label={filter.label}
                    onRemove={filter.onRemove}
                  />
                ))}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="ml-auto text-xs text-text-secondary transition-colors hover:text-text-primary"
                >
                  Limpiar todo
                </button>
              </div>
            ) : null}

            <div className="mt-5">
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
                  action={
                    hasAnyFilter ? (
                      <button type="button" onClick={clearAllFilters} className="btn btn-secondary btn-sm">
                        Limpiar filtros
                      </button>
                    ) : undefined
                  }
                />
              ) : null}
              {fixtures.data && fixtures.data.items.length > 0 ? (
                <div className="space-y-4">
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="table-head">
                        <tr>
                          <th>Fecha</th>
                          <th>Encuentro</th>
                          <th>Competición</th>
                          <th className="text-center">Marcador</th>
                          <th>Estado</th>
                          <th className="text-right">Predicción</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fixtures.data.items.map((fixture) => {
                          const hasScore =
                            fixture.status === 'FINISHED' &&
                            fixture.homeScore !== null &&
                            fixture.awayScore !== null;
                          return (
                            <tr
                              key={fixture.id}
                              className="border-b border-border/70 transition-colors last:border-0 hover:bg-surface-elevated/40"
                            >
                              <td className="table-cell whitespace-nowrap align-top">
                                <span className="block text-xs text-text-primary">
                                  {formatDate(fixture.scheduledAt)}
                                </span>
                                <span className="mt-0.5 block font-mono text-xs tabular-nums text-text-muted">
                                  {formatTime(fixture.scheduledAt)}
                                </span>
                              </td>
                              <td className="table-cell">
                                <Link
                                  href={`/partidos?fixture=${fixture.id}`}
                                  className="text-[13px] font-medium text-text-primary transition-colors hover:text-primary"
                                >
                                  {fixture.homeTeam.name}{' '}
                                  <span className="font-normal text-text-muted">vs</span>{' '}
                                  {fixture.awayTeam.name}
                                </Link>
                                {fixture.round ? (
                                  <span className="mt-0.5 block text-xs text-text-muted">
                                    {/^matchday/i.test(fixture.round)
                                      ? fixture.round
                                      : `Jornada ${fixture.round}`}
                                  </span>
                                ) : null}
                              </td>
                              <td className="table-cell align-top">
                                <span className="block text-xs text-text-secondary">
                                  {fixture.competition.name}
                                </span>
                                <span className="mt-0.5 block text-xs text-text-muted">
                                  {fixture.competition.country ?? 'Sin país'} ·{' '}
                                  {competitionTypeLabel(fixture.competition.type)} ·{' '}
                                  {fixture.season.label}
                                </span>
                              </td>
                              <td className="table-cell whitespace-nowrap text-center">
                                {hasScore ? (
                                  <span className="font-mono text-sm font-medium tabular-nums text-text-primary">
                                    {fixture.homeScore}–{fixture.awayScore}
                                  </span>
                                ) : (
                                  <span className="text-text-muted">—</span>
                                )}
                              </td>
                              <td className="table-cell">
                                <StatusBadge status={fixture.status} />
                              </td>
                              <td className="table-cell text-right">
                                {fixture.latestPredictionId ? (
                                  <Link
                                    href={`/predicciones?prediction=${fixture.latestPredictionId}`}
                                    className="link text-xs"
                                  >
                                    Ver predicción
                                  </Link>
                                ) : (
                                  <span className="text-xs text-text-muted">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <ul className="space-y-2 md:hidden">
                    {fixtures.data.items.map((fixture) => {
                      const hasScore =
                        fixture.status === 'FINISHED' &&
                        fixture.homeScore !== null &&
                        fixture.awayScore !== null;
                      return (
                        <li key={fixture.id} className="inset p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs tabular-nums text-text-secondary">
                              {formatDateTime(fixture.scheduledAt)}
                            </span>
                            <StatusBadge status={fixture.status} />
                          </div>
                          <Link
                            href={`/partidos?fixture=${fixture.id}`}
                            className="mt-2 block text-sm font-medium leading-snug text-text-primary hover:text-primary"
                          >
                            {fixture.homeTeam.name}{' '}
                            <span className="font-normal text-text-muted">vs</span>{' '}
                            {fixture.awayTeam.name}
                          </Link>
                          <p className="mt-1 text-xs text-text-secondary">
                            {fixture.competition.name} · {fixture.season.label}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-xs">
                            <span className="text-text-muted">
                              {fixture.round
                                ? /^matchday/i.test(fixture.round)
                                  ? fixture.round
                                  : `Jornada ${fixture.round}`
                                : (fixture.competition.country ?? 'Sin país')}
                            </span>
                            {hasScore ? (
                              <span className="font-mono text-sm font-medium tabular-nums text-text-primary">
                                {fixture.homeScore}–{fixture.awayScore}
                              </span>
                            ) : fixture.latestPredictionId ? (
                              <Link
                                href={`/predicciones?prediction=${fixture.latestPredictionId}`}
                                className="link"
                              >
                                Ver predicción
                              </Link>
                            ) : null}
                          </div>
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
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
