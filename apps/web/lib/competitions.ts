export const COUNTRY_ORDER = [
  'Colombia',
  'Brasil',
  'Argentina',
  'México',
  'España',
  'Italia',
  'Inglaterra',
] as const;

const COUNTRY_RANK = new Map<string, number>(COUNTRY_ORDER.map((country, index) => [country, index]));

const TYPE_LABELS: Record<string, string> = {
  LEAGUE: 'Liga',
  CUP: 'Copa',
  INTERNATIONAL: 'Internacional',
};

export const COMPETITION_TYPE_OPTIONS = [
  { value: 'LEAGUE', label: 'Ligas' },
  { value: 'CUP', label: 'Copas' },
  { value: 'INTERNATIONAL', label: 'Internacionales' },
] as const;

export function competitionTypeLabel(type: string | null | undefined): string {
  if (!type) return 'Sin tipo';
  return TYPE_LABELS[type.toUpperCase()] ?? type;
}

export function sortCompetitionCountries(countries: Iterable<string>): {
  domestic: string[];
  international: string[];
} {
  const unique = [...new Set(countries)].filter(Boolean);
  const domestic = unique
    .filter((country) => COUNTRY_RANK.has(country))
    .sort((a, b) => (COUNTRY_RANK.get(a) ?? 0) - (COUNTRY_RANK.get(b) ?? 0));
  const international = unique
    .filter((country) => !COUNTRY_RANK.has(country))
    .sort((a, b) => a.localeCompare(b, 'es'));
  return { domestic, international };
}

export function compareCompetitionsByCountryAndName(
  a: { country: string | null; name: string },
  b: { country: string | null; name: string },
): number {
  const rankA = a.country ? (COUNTRY_RANK.get(a.country) ?? 100) : 200;
  const rankB = b.country ? (COUNTRY_RANK.get(b.country) ?? 100) : 200;
  if (rankA !== rankB) return rankA - rankB;
  if ((a.country ?? '') !== (b.country ?? '')) {
    return (a.country ?? '').localeCompare(b.country ?? '', 'es');
  }
  return a.name.localeCompare(b.name, 'es');
}

/** Detecta la primera división de cada país (claves OpenFootball *.1). */
export function isTopDivisionLeague(competition: {
  type?: string | null;
  externalIds?: string[] | null;
  key?: string | null;
}): boolean {
  if (competition.type?.toUpperCase() !== 'LEAGUE') return false;
  const keys =
    competition.externalIds && competition.externalIds.length > 0
      ? competition.externalIds
      : competition.key
        ? [competition.key]
        : [];
  return keys.some((key) => /\.1$/i.test(key));
}
