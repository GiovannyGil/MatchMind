'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CalendarDays,
  Database,
  FlaskConical,
  Radio,
} from 'lucide-react';
import type { OverviewResponse } from '@matchmind/shared-types';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock, MetricCard } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { PitchDiagram } from '@/components/dashboard/pitch-diagram';
import { SystemStatusCard } from '@/components/system/system-status-card';
import { useAiStatus, useOverview } from '@/lib/queries';
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRelativeOrDate,
} from '@/lib/format';

function providerLabel(provider: OverviewResponse['providers'][number]): string {
  if (provider.lastCheckOk === null) return 'Sin comprobar';
  return provider.lastCheckOk ? 'Conectado' : 'Error';
}

export function DashboardView() {
  const overview = useOverview();
  const ai = useAiStatus();
  const data = overview.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Resumen"
        description="Estado de los datos importados, encuentros próximos, análisis recientes y salud de la plataforma."
        actions={
          <>
            <Link href="/centro-datos" className="btn btn-secondary">
              <Database size={16} strokeWidth={1.5} aria-hidden="true" />
              Centro de datos
            </Link>
            <Link href="/explorador" className="btn btn-primary">
              <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
              Explorar calendario
            </Link>
          </>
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

      {data ? <DashboardContent data={data} ai={ai} /> : null}
    </div>
  );
}

function DashboardContent({
  data,
  ai,
}: {
  data: OverviewResponse;
  ai: ReturnType<typeof useAiStatus>;
}) {
  const finishedShare =
    data.counts.fixtures > 0 ? data.counts.finishedFixtures / data.counts.fixtures : 0;
  const scheduledShare = Math.max(0, 1 - finishedShare);

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[14px] border border-border bg-surface p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-text-secondary">Partidos importados</p>
              <p className="mt-2 text-[40px] font-medium leading-none tabular-nums tracking-[-0.02em] text-text-primary">
                {formatNumber(data.counts.fixtures)}
              </p>
              <p className="mt-3 text-xs text-text-muted">
                {formatNumber(data.counts.competitions)} competiciones ·{' '}
                {formatNumber(data.counts.seasons)} temporadas · {formatNumber(data.counts.teams)}{' '}
                equipos
              </p>
            </div>
            <Link href="/explorador" className="btn btn-secondary btn-sm">
              Ver en el explorador
              <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6">
            <div
              className="flex h-2 overflow-hidden rounded-full bg-surface-elevated"
              role="img"
              aria-label={`${formatNumber(data.counts.finishedFixtures)} partidos finalizados y ${formatNumber(data.counts.scheduledFixtures)} programados`}
            >
              <div className="bg-primary" style={{ width: `${finishedShare * 100}%` }} />
              <div className="bg-border-strong" style={{ width: `${scheduledShare * 100}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5 text-xs">
              <span className="flex items-center gap-2 text-text-secondary">
                <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                Finalizados
                <span className="tabular-nums text-text-primary">
                  {formatNumber(data.counts.finishedFixtures)}
                </span>
                <span className="tabular-nums text-text-muted">
                  {formatPercent(finishedShare)}
                </span>
              </span>
              <span className="flex items-center gap-2 text-text-secondary">
                <span className="size-2 rounded-full bg-border-strong" aria-hidden="true" />
                Programados
                <span className="tabular-nums text-text-primary">
                  {formatNumber(data.counts.scheduledFixtures)}
                </span>
                <span className="tabular-nums text-text-muted">
                  {formatPercent(scheduledShare)}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <MetricCard
            label="Predicciones"
            value={formatNumber(data.counts.predictions)}
            hint={`${formatNumber(data.counts.analysisJobs)} trabajos de análisis`}
          />
          <MetricCard
            label="Importaciones"
            value={formatNumber(data.counts.ingestionRuns)}
            hint={`${formatNumber(data.providers.length)} proveedores registrados`}
          />
        </div>
      </div>

      {data.counts.fixtures === 0 ? (
        <Panel title="Empieza por importar datos">
          <div className="grid gap-6 sm:grid-cols-[1fr_200px] sm:items-center">
            <div>
              <p className="max-w-lg text-sm leading-relaxed text-text-secondary">
                MatchMind construye sus análisis desde datos trazables. Revisa los proveedores en el
                Centro de datos, lanza una importación y después ejecuta un análisis desde Partidos
                para obtener probabilidades reproducibles.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link href="/centro-datos" className="btn btn-primary">
                  <Database size={16} strokeWidth={1.5} aria-hidden="true" />
                  Ir al Centro de datos
                </Link>
                <Link href="/laboratorio-modelos" className="btn btn-secondary">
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
              <Link href="/partidos" className="link text-xs">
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
                      className="-mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-2 py-3 transition-colors hover:bg-surface-elevated"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {fixture.homeTeam.name} <span className="text-text-muted">vs</span>{' '}
                          {fixture.awayTeam.name}
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {fixture.competition.name} · {fixture.season.label}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-text-secondary">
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
              <Link href="/predicciones" className="link text-xs">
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
                    <li
                      key={job.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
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
              <Link href="/centro-datos" className="link text-xs">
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
                  <li
                    key={run.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/centro-datos?run=${run.id}`}
                        className="block text-sm font-medium text-text-primary hover:text-primary"
                      >
                        {run.providerKey}{' '}
                        <span className="font-normal text-text-secondary">
                          · {run.mode === 'DRY_RUN' ? 'simulación' : 'importación real'}
                        </span>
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
                No se pudo consultar el estado de Ollama. El resto de la plataforma sigue disponible.
              </p>
            ) : ai.data ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    status={
                      ai.data.status === 'ready'
                        ? 'READY'
                        : ai.data.status === 'model_missing'
                          ? 'MODEL_MISSING'
                          : 'OFFLINE'
                    }
                  />
                  <span className="font-mono text-xs text-text-muted">
                    {ai.data.configuredModel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-text-secondary">{ai.data.message}</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  <Link href="/analista-ia" className="link inline-flex items-center gap-1.5">
                    <BrainCircuit size={14} strokeWidth={1.5} aria-hidden="true" />
                    Abrir Analista IA
                  </Link>
                  <Link
                    href="/laboratorio-modelos"
                    className="link inline-flex items-center gap-1.5"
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
                icon={Radio}
                title="Sin proveedores registrados"
                description="Revisa los proveedores disponibles en el Centro de datos."
              />
            ) : (
              <ul className="space-y-2.5">
                {data.providers.map((provider) => (
                  <li key={provider.key} className="inset p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-text-primary">{provider.name}</p>
                      {provider.lastCheckOk === null ? (
                        <ToneBadge tone="neutral">
                          <Radio size={12} strokeWidth={1.5} aria-hidden="true" />
                          {providerLabel(provider)}
                        </ToneBadge>
                      ) : provider.lastCheckOk ? (
                        <ToneBadge tone="success">
                          <Radio size={12} strokeWidth={1.5} aria-hidden="true" />
                          {providerLabel(provider)}
                        </ToneBadge>
                      ) : (
                        <ToneBadge tone="danger">
                          <Radio size={12} strokeWidth={1.5} aria-hidden="true" />
                          {providerLabel(provider)}
                        </ToneBadge>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                      {provider.lastCheckMessage ?? 'Aún no se ha comprobado este proveedor.'}
                    </p>
                    {provider.lastCheckedAt ? (
                      <p className="mt-1 text-xs text-text-muted">
                        Último chequeo: {formatRelativeOrDate(provider.lastCheckedAt)}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <Link href="/centro-datos" className="link mt-4 inline-flex text-xs">
              Revisar proveedores e importaciones
            </Link>
          </Panel>

          <InfoNote>
            MatchMind no procesa apuestas reales ni garantiza resultados. Las probabilidades son
            estimaciones del modelo y deben leerse junto a su incertidumbre.
          </InfoNote>
        </div>
      </div>
    </>
  );
}
