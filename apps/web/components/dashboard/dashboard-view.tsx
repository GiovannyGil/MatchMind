'use client';

import Link from 'next/link';
import {
  Activity,
  BrainCircuit,
  CalendarDays,
  Database,
  FlaskConical,
  Radio,
  TrendingUp,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { LoadingBlock, ErrorBanner, MetricCard } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { PitchDiagram } from '@/components/dashboard/pitch-diagram';
import { SystemStatusCard } from '@/components/system/system-status-card';
import { useAiStatus, useOverview } from '@/lib/queries';
import { formatDateTime, formatNumber, formatRelativeOrDate } from '@/lib/format';

export function DashboardView() {
  const overview = useOverview();
  const ai = useAiStatus();
  const data = overview.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resumen"
        description="Centro de control de MatchMind: datos importados, análisis recientes y estado de la IA local."
        actions={
          <Link
            href="/partidos"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-background transition-colors hover:bg-primary-hover"
          >
            <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
            Ir a Partidos
          </Link>
        }
      />

      {overview.isLoading ? <LoadingBlock label="Cargando resumen…" /> : null}
      {overview.isError ? (
        <ErrorBanner
          error={overview.error}
          onRetry={() => void overview.refetch()}
          title="No se pudo cargar el resumen"
        />
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Partidos"
              value={formatNumber(data.counts.fixtures)}
              hint={`${formatNumber(data.counts.finishedFixtures)} finalizados · ${formatNumber(data.counts.scheduledFixtures)} programados`}
            />
            <MetricCard
              label="Predicciones"
              value={formatNumber(data.counts.predictions)}
              hint={`${formatNumber(data.counts.analysisJobs)} trabajos de análisis`}
            />
            <MetricCard
              label="Equipos"
              value={formatNumber(data.counts.teams)}
              hint={`${formatNumber(data.counts.competitions)} competiciones · ${formatNumber(data.counts.seasons)} temporadas`}
            />
            <MetricCard
              label="Importaciones"
              value={formatNumber(data.counts.ingestionRuns)}
              hint={`${formatNumber(data.providers.length)} proveedor(es) registrado(s)`}
            />
          </div>

          {data.counts.fixtures === 0 ? (
            <Panel title="Empieza por importar datos">
              <div className="grid gap-6 sm:grid-cols-[1fr_200px] sm:items-center">
                <div>
                  <p className="max-w-lg text-sm leading-relaxed text-text-secondary">
                    MatchMind construye sus análisis desde datos trazables. Revisa el proveedor
                    OpenFootball en el Centro de datos, lanza una importación y después ejecuta un
                    análisis desde Partidos para obtener probabilidades reproducibles.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Link
                      href="/centro-datos"
                      className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3.5 text-sm font-medium text-background transition-colors hover:bg-primary-hover"
                    >
                      <Database size={16} strokeWidth={1.5} aria-hidden="true" />
                      Ir al Centro de datos
                    </Link>
                    <Link
                      href="/laboratorio-modelos"
                      className="inline-flex h-9 items-center rounded-md border border-border px-3.5 text-sm text-text-primary transition-colors hover:bg-surface-elevated"
                    >
                      Ver modelos
                    </Link>
                  </div>
                </div>
                <PitchDiagram />
              </div>
            </Panel>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <Panel
                title="Próximos partidos"
                description="Los encuentros programados más cercanos según los datos importados."
                actions={
                  <Link href="/partidos" className="text-xs text-primary hover:underline">
                    Ver todos
                  </Link>
                }
              >
                {data.upcomingFixtures.length === 0 ? (
                  <EmptyState
                    compact
                    icon={CalendarDays}
                    title="Sin partidos programados"
                    description="Importa una temporada en curso o futura para ver próximos encuentros."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {data.upcomingFixtures.map((fixture) => (
                      <li key={fixture.id}>
                        <Link
                          href={`/partidos?fixture=${fixture.id}`}
                          className="-mx-2 flex flex-wrap items-center justify-between gap-2 rounded-md px-2 py-2.5 transition-colors hover:bg-surface-elevated"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-text-primary">
                              {fixture.homeTeam.name} vs {fixture.awayTeam.name}
                            </p>
                            <p className="mt-0.5 text-xs text-text-secondary">
                              {fixture.competition.name} · {fixture.season.label}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs tabular-nums text-text-secondary">
                            {formatDateTime(fixture.scheduledAt)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <Panel
                title="Análisis recientes"
                description="Trabajos del motor estadístico y su estado actual."
                actions={
                  <Link href="/predicciones" className="text-xs text-primary hover:underline">
                    Predicciones
                  </Link>
                }
              >
                {data.recentAnalysisJobs.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Activity}
                    title="Sin análisis generados"
                    description="Abre un partido en Partidos y pulsa «Ejecutar análisis» para generar una predicción."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {data.recentAnalysisJobs.map((job) => {
                      const href = job.predictionId
                        ? `/predicciones?prediction=${job.predictionId}`
                        : `/partidos?fixture=${job.fixtureId ?? ''}`;
                      return (
                        <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                          <div className="min-w-0">
                            <Link
                              href={href}
                              className="block truncate text-sm font-medium text-text-primary hover:text-primary"
                            >
                              {job.fixture
                                ? `${job.fixture.homeTeam.name} vs ${job.fixture.awayTeam.name}`
                                : job.id}
                            </Link>
                            <p className="mt-0.5 text-xs text-text-secondary">
                              {job.fixture
                                ? `${job.fixture.competition.name} · ${job.fixture.season.label}`
                                : 'Sin partido asociado'}{' '}
                              · {formatDateTime(job.createdAt)}
                            </p>
                          </div>
                          <StatusBadge status={job.status} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Panel>

              <Panel
                title="Últimas importaciones"
                description="Ejecuciones de ingesta y sus contadores principales."
                actions={
                  <Link href="/centro-datos" className="text-xs text-primary hover:underline">
                    Centro de datos
                  </Link>
                }
              >
                {data.latestIngestionRuns.length === 0 ? (
                  <EmptyState
                    compact
                    icon={Database}
                    title="Sin importaciones"
                    description="Lanza una importación desde el Centro de datos para poblar la base local."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {data.latestIngestionRuns.map((run) => (
                      <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <Link
                            href={`/centro-datos?run=${run.id}`}
                            className="block text-sm font-medium text-text-primary hover:text-primary"
                          >
                            {run.providerKey} · {run.mode === 'DRY_RUN' ? 'Simulación' : 'Importación real'}
                          </Link>
                          <p className="mt-0.5 text-xs text-text-secondary">
                            {formatDateTime(run.requestedAt)} · {formatNumber(run.matchesRead)} partidos
                            leídos · {formatNumber(run.recordsInserted)} insertados ·{' '}
                            {formatNumber(run.recordsSkipped)} sin cambios
                          </p>
                        </div>
                        <StatusBadge status={run.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>

            <div className="space-y-6">
              <SystemStatusCard />

              <Panel title="Asistente IA local (opcional)">
                {ai.isLoading ? (
                  <LoadingBlock label="Comprobando Ollama…" />
                ) : ai.isError ? (
                  <p className="text-xs leading-relaxed text-text-secondary">
                    No se pudo consultar el estado de Ollama. El resto de la plataforma sigue
                    disponible.
                  </p>
                ) : ai.data ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge
                        status={
                          ai.data.status === 'ready'
                            ? 'READY'
                            : ai.data.status === 'model_missing'
                              ? 'MODEL_MISSING'
                              : 'OFFLINE'
                        }
                      />
                      <span className="text-xs text-text-secondary">{ai.data.configuredModel}</span>
                    </div>
                    <p className="text-xs leading-relaxed text-text-secondary">{ai.data.message}</p>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <Link
                        href="/analista-ia"
                        className="inline-flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <BrainCircuit size={14} strokeWidth={1.5} aria-hidden="true" />
                        Abrir Analista IA
                      </Link>
                      <Link
                        href="/laboratorio-modelos"
                        className="inline-flex items-center gap-1.5 text-primary hover:underline"
                      >
                        <FlaskConical size={14} strokeWidth={1.5} aria-hidden="true" />
                        Modelos
                      </Link>
                    </div>
                  </div>
                ) : null}
              </Panel>

              <Panel title="Cobertura y proveniencia">
                {data.providers.length === 0 ? (
                  <EmptyState
                    compact
                    icon={TrendingUp}
                    title="Sin proveedores registrados"
                    description="Revisa los proveedores disponibles en el Centro de datos."
                  />
                ) : (
                  <ul className="space-y-3">
                    {data.providers.map((provider) => (
                      <li key={provider.key} className="rounded-lg border border-border bg-background/40 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-text-primary">{provider.name}</p>
                          {provider.lastCheckOk === null ? (
                            <ToneBadge tone="neutral">
                              <Radio size={11} strokeWidth={1.5} aria-hidden="true" />
                              Sin comprobar
                            </ToneBadge>
                          ) : provider.lastCheckOk ? (
                            <ToneBadge tone="success">Conectado</ToneBadge>
                          ) : (
                            <ToneBadge tone="danger">Error</ToneBadge>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
                          {provider.lastCheckMessage ?? 'Aún no se ha comprobado este proveedor.'}
                        </p>
                        {provider.lastCheckedAt ? (
                          <p className="mt-1 text-[11px] text-text-secondary">
                            Último chequeo: {formatRelativeOrDate(provider.lastCheckedAt)}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>

              <p className="px-1 text-xs leading-relaxed text-text-secondary">
                MatchMind no procesa apuestas reales ni garantiza resultados. Las probabilidades son
                estimaciones del modelo y deben leerse junto a su incertidumbre.
              </p>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
