'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BrainCircuit,
  CalendarDays,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  AiExplanationResponse,
  AnalysisResultPayload,
  PredictionDetail,
  PredictionSummary,
  ScoreMatrix,
} from '@matchmind/shared-types';
import { HorizontalBarChart, ProbabilityBarChart } from '@/components/charts/probability-bar-chart';
import { ExplanationView } from '@/components/ai/explanation-view';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { usePrediction, usePredictions } from '@/lib/queries';
import { apiPost } from '@/services/api';
import { formatDateTime, formatDecimal, formatNumber, formatPercent } from '@/lib/format';

function TopScorelines({ matrix }: { matrix: ScoreMatrix }) {
  const top = useMemo(
    () =>
      [...matrix.entries]
        .sort((a, b) => b.probability - a.probability)
        .slice(0, 8)
        .map((entry) => ({
          name: `${entry.home}-${entry.away}`,
          value: Math.round(entry.probability * 10000) / 100,
        })),
    [matrix.entries],
  );

  return <HorizontalBarChart data={top} height={260} />;
}

function ScoreMatrixGrid({ matrix }: { matrix: ScoreMatrix }) {
  const size = matrix.maxGoals + 1;
  const lookup = useMemo(() => {
    const map = new Map<string, number>();
    let max = 0;
    for (const entry of matrix.entries) {
      map.set(`${entry.home}-${entry.away}`, entry.probability);
      if (entry.probability > max) max = entry.probability;
    }
    return { map, max };
  }, [matrix.entries]);

  const indices = Array.from({ length: size }, (_, index) => index);

  return (
    <div className="overflow-x-auto">
      <div
        className="grid min-w-[560px] gap-1 text-[10px]"
        style={{ gridTemplateColumns: `36px repeat(${size}, minmax(0, 1fr))` }}
        role="table"
        aria-label="Matriz de marcadores"
      >
        <div className="flex items-center justify-center text-text-secondary" role="columnheader">
          L\V
        </div>
        {indices.map((away) => (
          <div
            key={`h-${away}`}
            className="py-1 text-center font-medium tabular-nums text-text-secondary"
            role="columnheader"
          >
            {away}
          </div>
        ))}
        {indices.map((home) => (
          <div key={`row-${home}`} className="contents" role="row">
            <div
              className="flex items-center justify-center font-medium tabular-nums text-text-secondary"
              role="rowheader"
            >
              {home}
            </div>
            {indices.map((away) => {
              const probability = lookup.map.get(`${home}-${away}`) ?? 0;
              const alpha = lookup.max > 0 ? Math.min(0.85, (probability / lookup.max) * 0.75) : 0;
              return (
                <div
                  key={`c-${home}-${away}`}
                  role="cell"
                  title={`${home}-${away}: ${formatPercent(probability, 2)}`}
                  className="rounded px-1 py-1 text-center tabular-nums text-text-primary"
                  style={{ backgroundColor: `rgba(5, 209, 46, ${alpha.toFixed(3)})` }}
                >
                  {(probability * 100).toFixed(1)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-text-secondary">
        Valores en porcentaje. Filas: goles del equipo local. Columnas: goles del visitante. Matriz
        truncada a {matrix.maxGoals} goles por equipo y renormalizada ({matrix.normalization}).
      </p>
    </div>
  );
}

function ResultDetails({ result }: { result: AnalysisResultPayload }) {
  const probs = result.probabilities;
  const barData = [
    { name: 'Local', value: probs.homeWin * 100, fill: '#05d12e' },
    { name: 'Empate', value: probs.draw * 100, fill: '#f59e0b' },
    { name: 'Visitante', value: probs.awayWin * 100, fill: '#3b82f6' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Probabilidades 1X2" description="Mercado calculado a partir de la matriz de marcadores.">
          <ProbabilityBarChart data={barData} height={230} />
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <dt className="text-text-secondary">Local</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
                {formatPercent(probs.homeWin)}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Empate</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
                {formatPercent(probs.draw)}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">Visitante</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
                {formatPercent(probs.awayWin)}
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Goles esperados y mercados derivados">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border bg-background/40 p-3">
              <p className="text-[11px] text-text-secondary">xG local</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-text-primary">
                {result.expectedGoals ? formatDecimal(result.expectedGoals.home, 2) : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background/40 p-3">
              <p className="text-[11px] text-text-secondary">xG visitante</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-text-primary">
                {result.expectedGoals ? formatDecimal(result.expectedGoals.away, 2) : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background/40 p-3">
              <p className="text-[11px] text-text-secondary">xG total</p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-text-primary">
                {result.expectedGoals ? formatDecimal(result.expectedGoals.total, 2) : '—'}
              </p>
            </div>
          </div>

          {result.markets ? (
            <div className="mt-4 space-y-4">
              <div>
                <h3 className="mb-2 text-xs font-medium text-text-secondary">Más / menos goles</h3>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-text-secondary">
                      <th className="py-1.5 pr-2 font-medium">Línea</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Más</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Menos</th>
                      <th className="py-1.5 text-right font-medium">Push</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.markets.overUnder.map((market) => (
                      <tr key={market.line}>
                        <td className="py-1.5 pr-2 tabular-nums text-text-primary">
                          {formatDecimal(market.line, 1)}
                        </td>
                        <td className="py-1.5 pr-2 text-right tabular-nums text-text-primary">
                          {formatPercent(market.over)}
                        </td>
                        <td className="py-1.5 pr-2 text-right tabular-nums text-text-primary">
                          {formatPercent(market.under)}
                        </td>
                        <td className="py-1.5 text-right tabular-nums text-text-secondary">
                          {market.push > 0 ? formatPercent(market.push) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-medium text-text-secondary">Ambos equipos marcan (BTTS)</h3>
                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="rounded-lg border border-border bg-background/40 p-2.5">
                    <p className="text-text-secondary">Sí</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
                      {formatPercent(result.markets.btts.yes)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background/40 p-2.5">
                    <p className="text-text-secondary">No</p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-text-primary">
                      {formatPercent(result.markets.btts.no)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Marcadores más probables"
          description="Top 8 de la distribución de marcadores."
        >
          {result.scoreMatrix ? (
            <TopScorelines matrix={result.scoreMatrix} />
          ) : (
            <p className="text-xs text-text-secondary">Sin matriz de marcadores.</p>
          )}
        </Panel>

        <Panel
          title="Monte Carlo"
          description="Simulación reproducible con semilla para contrastar la matriz."
        >
          {result.monteCarlo ? (
            <div className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <ToneBadge tone="neutral">
                  {formatNumber(result.monteCarlo.simulations)} simulaciones
                </ToneBadge>
                <ToneBadge tone="neutral">Semilla {result.monteCarlo.seed}</ToneBadge>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border text-text-secondary">
                    <th className="py-1.5 pr-2 font-medium">Resultado</th>
                    <th className="py-1.5 pr-2 text-right font-medium">Matriz</th>
                    <th className="py-1.5 text-right font-medium">Monte Carlo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <tr>
                    <td className="py-1.5 pr-2 text-text-primary">Local</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums text-text-secondary">
                      {formatPercent(probs.homeWin)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-text-primary">
                      {formatPercent(result.monteCarlo.probabilities.homeWin)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-text-primary">Empate</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums text-text-secondary">
                      {formatPercent(probs.draw)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-text-primary">
                      {formatPercent(result.monteCarlo.probabilities.draw)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-text-primary">Visitante</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums text-text-secondary">
                      {formatPercent(probs.awayWin)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-text-primary">
                      {formatPercent(result.monteCarlo.probabilities.awayWin)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1.5 pr-2 text-text-primary">BTTS sí</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums text-text-secondary">
                      {result.markets ? formatPercent(result.markets.btts.yes) : '—'}
                    </td>
                    <td className="py-1.5 text-right tabular-nums text-text-primary">
                      {formatPercent(result.monteCarlo.btts.yes)}
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[11px] leading-relaxed text-text-secondary">
                Las pequeñas diferencias entre ambos métodos son esperables por el muestreo; el
                resultado oficial de los mercados es el derivado de la matriz.
              </p>
            </div>
          ) : (
            <p className="text-xs text-text-secondary">Sin resumen Monte Carlo.</p>
          )}
        </Panel>
      </div>

      {result.scoreMatrix ? (
        <Panel
          title="Matriz de marcadores"
          description="Distribución conjunta de goles local y visitante."
        >
          <ScoreMatrixGrid matrix={result.scoreMatrix} />
        </Panel>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Características del modelo" description="Parámetros y tasas estimadas antes del corte.">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {[
              ['Ventana', result.features.windowSize ?? '—'],
              ['Decaimiento por recencia', result.features.recencyDecay ?? '—'],
              ['Partidos previos (prior)', result.features.priorMatches ?? '—'],
              ['Partidos en histórico', result.features.historyMatches ?? '—'],
              ['Partidos local en base', result.features.homeTeamMatches ?? '—'],
              ['Partidos visitante en base', result.features.awayTeamMatches ?? '—'],
              ['λ local', result.features.lambdaHome ?? '—'],
              ['λ visitante', result.features.lambdaAway ?? '—'],
              ['Ataque local', result.features.homeAttackRate ?? '—'],
              ['Defensa local', result.features.homeDefenseRate ?? '—'],
              ['Ataque visitante', result.features.awayAttackRate ?? '—'],
              ['Defensa visitante', result.features.awayDefenseRate ?? '—'],
              ['Goles liga local/partido', result.features.leagueHomeGoalsPerMatch ?? '—'],
              ['Goles liga visitante/partido', result.features.leagueAwayGoalsPerMatch ?? '—'],
              ['Puntos/partido local', result.features.homeRecentPointsPerMatch ?? '—'],
              ['Puntos/partido visitante', result.features.awayRecentPointsPerMatch ?? '—'],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex items-baseline justify-between gap-2 border-b border-border/60 pb-1.5">
                <dt className="text-text-secondary">{label}</dt>
                <dd className="tabular-nums text-text-primary">
                  {typeof value === 'number' ? formatDecimal(value, 4) : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>

        <div className="space-y-6">
          <Panel title="Calidad de datos y limitaciones">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={result.dataQuality.level} />
              {result.dataQuality.missingFields.map((field) => (
                <ToneBadge key={field} tone="warning">
                  Falta: {field}
                </ToneBadge>
              ))}
            </div>
            {result.dataQuality.warnings.length > 0 ? (
              <ul className="mb-3 list-inside list-disc space-y-1 text-xs text-text-secondary">
                {result.dataQuality.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}
            <h3 className="mb-1 text-xs font-medium text-text-primary">Limitaciones declaradas</h3>
            <ul className="list-inside list-disc space-y-1 text-xs text-text-secondary">
              {result.limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </Panel>

          <Panel title="Fuentes y metadatos">
            <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-text-secondary">Contrato</dt>
                <dd className="mt-0.5 text-text-primary">{result.contractVersion}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">Versión de modelo</dt>
                <dd className="mt-0.5 text-text-primary">{result.modelVersion}</dd>
              </div>
              {Object.entries(result.metadata).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-text-secondary">{key}</dt>
                  <dd className="mt-0.5 break-words text-text-primary">{value}</dd>
                </div>
              ))}
            </dl>
            <ul className="space-y-1 text-xs text-text-secondary">
              {result.sources.map((source) => (
                <li key={`${source.providerKey}-${source.url ?? source.name}`}>
                  {source.name}
                  {source.license ? ` · ${source.license}` : ''}
                  {source.retrievedAt ? ` · obtenido ${formatDateTime(source.retrievedAt)}` : ''}
                  {source.url ? (
                    <>
                      {' · '}
                      <a href={source.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        fuente
                      </a>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function PredictionDetailView({ prediction }: { prediction: PredictionDetail }) {
  const queryClient = useQueryClient();
  const [explainError, setExplainError] = useState<unknown>(null);

  const explain = useMutation({
    mutationFn: () =>
      apiPost<AiExplanationResponse>(`ai/analyses/${prediction.analysisJobId ?? ''}/explanation`),
    onSuccess: () => {
      setExplainError(null);
      void queryClient.invalidateQueries({ queryKey: ['prediction', prediction.id] });
      void queryClient.invalidateQueries({ queryKey: ['analysis-job', prediction.analysisJobId] });
    },
    onError: (error) => {
      setExplainError(error);
    },
  });

  const result = prediction.result;

  return (
    <div className="space-y-6">
      <Panel>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-text-secondary">
              {prediction.fixture
                ? `${prediction.fixture.competition.name} · ${prediction.fixture.season.label} · ${formatDateTime(prediction.fixture.scheduledAt)}`
                : 'Partido no disponible'}
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-text-primary">
              {prediction.fixture
                ? `${prediction.fixture.homeTeam.name} vs ${prediction.fixture.awayTeam.name}`
                : prediction.id}
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Corte de información: {formatDateTime(prediction.predictionCutoff)} · Generada:{' '}
              {formatDateTime(prediction.generatedAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <ToneBadge tone="neutral">{prediction.model.label}</ToneBadge>
            {prediction.dataQuality ? <StatusBadge status={prediction.dataQuality.level} /> : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs">
          <Link
            href={`/partidos?fixture=${prediction.fixtureId}`}
            className="inline-flex items-center gap-1.5 text-primary hover:underline"
          >
            <CalendarDays size={14} strokeWidth={1.5} aria-hidden="true" />
            Abrir en Match Center
          </Link>
          <Link
            href={`/analista-ia?analysis=${prediction.analysisJobId ?? ''}`}
            className="inline-flex items-center gap-1.5 text-primary hover:underline"
          >
            <BrainCircuit size={14} strokeWidth={1.5} aria-hidden="true" />
            Analista IA
          </Link>
          <span className="text-text-secondary">ID: <span className="font-mono">{prediction.id}</span></span>
        </div>
      </Panel>

      {result ? (
        <ResultDetails result={result} />
      ) : (
        <Panel>
          <EmptyState
            icon={Activity}
            title="Resultado estadístico no disponible"
            description="La predicción existe pero no se encontró el resultado asociado del trabajo de análisis."
          />
        </Panel>
      )}

      <Panel
        title="Explicación con IA local (opcional)"
        description="Ollama redacta una explicación a partir del resultado guardado. Sus cifras se validan contra el cálculo y nunca lo modifican."
        actions={
          prediction.analysisJobId ? (
            <button
              type="button"
              onClick={() => explain.mutate()}
              disabled={explain.isPending}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-background transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {explain.isPending ? (
                <RefreshCw size={13} strokeWidth={1.5} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Sparkles size={13} strokeWidth={1.5} aria-hidden="true" />
              )}
              {explain.isPending ? 'Generando…' : 'Generar explicación'}
            </button>
          ) : null
        }
      >
        {explainError ? (
          <div className="mb-3">
            <ErrorBanner
              error={explainError}
              title="No se pudo generar la explicación"
            />
          </div>
        ) : null}

        {prediction.explanations.length === 0 ? (
          <p className="text-xs leading-relaxed text-text-secondary">
            Aún no hay explicaciones guardadas para esta predicción. Si Ollama no está disponible,
            el resto de la plataforma sigue funcionando con normalidad.
          </p>
        ) : (
          <div className="space-y-3">
            {prediction.explanations.map((explanation, index) => (
              <div key={explanation.id}>
                {index === 0 ? (
                  <p className="mb-2 text-[11px] text-text-secondary">
                    Mostrando la explicación más reciente ({prediction.explanations.length} guardada(s)).
                  </p>
                ) : null}
                {index === 0 ? <ExplanationView explanation={explanation} /> : null}
              </div>
            ))}
          </div>
        )}
      </Panel>

      <InfoNote>
        <Target size={13} strokeWidth={1.5} aria-hidden="true" className="mr-1 inline" />
        Esta predicción es un registro histórico reproducible: conserva su fecha de corte, modelo y
        resultado aunque lleguen datos nuevos.
      </InfoNote>
    </div>
  );
}

function PredictionListItem({
  prediction,
  active,
  onSelect,
}: {
  prediction: PredictionSummary;
  active: boolean;
  onSelect: () => void;
}) {
  const topOutcome = useMemo(() => {
    const p = prediction.probabilities;
    if (p.homeWin >= p.draw && p.homeWin >= p.awayWin) return ['Local', p.homeWin] as const;
    if (p.awayWin >= p.draw) return ['Visitante', p.awayWin] as const;
    return ['Empate', p.draw] as const;
  }, [prediction.probabilities]);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? 'true' : undefined}
      className={`w-full rounded-md border p-2.5 text-left text-xs transition-colors ${
        active ? 'border-primary/50 bg-primary/5' : 'border-transparent hover:bg-surface-elevated'
      }`}
    >
      <span className="block font-medium text-text-primary">
        {prediction.fixture
          ? `${prediction.fixture.homeTeam.name} vs ${prediction.fixture.awayTeam.name}`
          : prediction.id}
      </span>
      <span className="mt-0.5 block text-text-secondary">
        {prediction.fixture
          ? `${prediction.fixture.competition.name} · ${formatDateTime(prediction.fixture.scheduledAt)}`
          : formatDateTime(prediction.generatedAt)}
      </span>
      <span className="mt-1 block text-text-secondary">
        {topOutcome[0]} {formatPercent(topOutcome[1])} · {prediction.model.label}
      </span>
    </button>
  );
}

export function PredictionsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get('prediction');
  const [page, setPage] = useState(1);
  const predictions = usePredictions({ page, pageSize: 10 });
  const prediction = usePrediction(selectedId);

  function selectPrediction(id: string) {
    router.replace(`/predicciones?prediction=${encodeURIComponent(id)}`, { scroll: false });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Predicciones"
        description="Predicciones persistidas con su modelo, corte de información, distribuciones de marcador, mercados, calidad de datos y explicaciones."
      />

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Panel title="Predicciones guardadas">
          {predictions.isLoading ? <LoadingBlock label="Cargando predicciones…" /> : null}
          {predictions.isError ? (
            <ErrorBanner
              error={predictions.error}
              onRetry={() => void predictions.refetch()}
              title="No se pudieron cargar las predicciones"
            />
          ) : null}
          {predictions.data && predictions.data.items.length === 0 ? (
            <EmptyState
              compact
              icon={Activity}
              title="Sin predicciones"
              description="Ejecuta un análisis desde Match Center para guardar la primera predicción."
              action={
                <Link
                  href="/partidos"
                  className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-background transition-colors hover:bg-primary-hover"
                >
                  Ir a Partidos
                </Link>
              }
            />
          ) : null}
          {predictions.data && predictions.data.items.length > 0 ? (
            <div className="space-y-2">
              <ul className="max-h-[520px] space-y-1 overflow-y-auto pr-1">
                {predictions.data.items.map((item) => (
                  <li key={item.id}>
                    <PredictionListItem
                      prediction={item}
                      active={selectedId === item.id}
                      onSelect={() => selectPrediction(item.id)}
                    />
                  </li>
                ))}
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
                  {predictions.data.page}/{Math.max(1, Math.ceil(predictions.data.total / predictions.data.pageSize))}
                </span>
                <button
                  type="button"
                  disabled={predictions.data.page * predictions.data.pageSize >= predictions.data.total}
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
          {!selectedId ? (
            <Panel>
              <EmptyState
                icon={Activity}
                title="Selecciona una predicción"
                description="Elige una predicción de la lista para ver su análisis completo o ejecuta un nuevo análisis desde Match Center."
              />
            </Panel>
          ) : prediction.isLoading ? (
            <Panel>
              <LoadingBlock label="Cargando predicción…" />
            </Panel>
          ) : prediction.isError ? (
            <Panel>
              <ErrorBanner
                error={prediction.error}
                onRetry={() => void prediction.refetch()}
                title="No se pudo cargar la predicción"
              />
            </Panel>
          ) : prediction.data ? (
            <PredictionDetailView prediction={prediction.data} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
