import Link from 'next/link';
import { Activity, CalendarDays, Database, TrendingUp } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { PitchDiagram } from '@/components/dashboard/pitch-diagram';
import { SystemStatusCard } from '@/components/system/system-status-card';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Resumen</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Centro de control de MatchMind. Todavía no hay competiciones ni partidos cargados.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section
            aria-labelledby="primeros-pasos"
            className="rounded-xl border border-border bg-surface p-6"
          >
            <div className="grid gap-6 sm:grid-cols-[1fr_200px] sm:items-center">
              <div>
                <h2
                  id="primeros-pasos"
                  className="text-lg font-semibold tracking-tight text-text-primary"
                >
                  Empieza por conectar una fuente de datos
                </h2>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-text-secondary">
                  MatchMind construye sus análisis desde datos trazables. Configura un proveedor,
                  importa competiciones y partidos, y luego ejecuta un análisis para ver
                  probabilidades reproducibles con su modelo y fecha de corte.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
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
          </section>

          <div className="grid gap-6 sm:grid-cols-2">
            <section
              aria-labelledby="proximos-partidos"
              className="rounded-xl border border-border bg-surface p-5"
            >
              <h2 id="proximos-partidos" className="text-sm font-medium text-text-primary">
                Próximos partidos
              </h2>
              <EmptyState
                compact
                icon={CalendarDays}
                title="Sin partidos programados"
                description="Aquí aparecerán los próximos encuentros cuando se importen fixtures."
              />
            </section>

            <section
              aria-labelledby="analisis-recientes"
              className="rounded-xl border border-border bg-surface p-5"
            >
              <h2 id="analisis-recientes" className="text-sm font-medium text-text-primary">
                Análisis recientes
              </h2>
              <EmptyState
                compact
                icon={Activity}
                title="Sin análisis generados"
                description="Los trabajos del motor analítico y sus resultados se listarán aquí."
              />
            </section>
          </div>
        </div>

        <div className="space-y-6">
          <SystemStatusCard />

          <section
            aria-labelledby="calidad-datos"
            className="rounded-xl border border-border bg-surface p-5"
          >
            <h2 id="calidad-datos" className="text-sm font-medium text-text-primary">
              Cobertura y calidad de datos
            </h2>
            <EmptyState
              compact
              icon={TrendingUp}
              title="Sin proveedores configurados"
              description="La calidad, la fecha de actualización y la procedencia de cada dato se mostrarán aquí."
            />
          </section>

          <p className="px-1 text-xs leading-relaxed text-text-secondary">
            MatchMind no procesa apuestas reales ni garantiza resultados. Las probabilidades son
            estimaciones del modelo y deben leerse junto a su incertidumbre.
          </p>
        </div>
      </div>
    </div>
  );
}
