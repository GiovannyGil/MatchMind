'use client';

import { useEffect, useState } from 'react';
import { LoaderCircle, RotateCw } from 'lucide-react';
import type { HealthResponse } from '@matchmind/shared-types';
import { API_BASE_URL, fetchHealth } from '@/services/api';
import { formatTime } from '@/lib/format';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'success'; data: HealthResponse }
  | { kind: 'error'; message: string };

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo contactar la API.';
}

export function SystemStatusCard() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitial() {
      try {
        const data = await fetchHealth(controller.signal);
        if (controller.signal.aborted) return;
        setState({ kind: 'success', data });
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({ kind: 'error', message: toErrorMessage(error) });
      }
    }

    void loadInitial();
    return () => controller.abort();
  }, []);

  const isRefreshing = state.kind === 'loading';

  async function refresh() {
    setState({ kind: 'loading' });
    try {
      const data = await fetchHealth();
      setState({ kind: 'success', data });
    } catch (error) {
      setState({ kind: 'error', message: toErrorMessage(error) });
    }
  }

  return (
    <section
      aria-labelledby="estado-sistema"
      className="rounded-[14px] border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="estado-sistema" className="text-[15px] font-medium text-text-primary">
            Estado del sistema
          </h2>
          <p className="mt-1 text-[13px] text-text-secondary">API y base de datos local</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={isRefreshing}
          className="btn btn-secondary btn-icon btn-sm"
          aria-label="Comprobar de nuevo"
          title="Comprobar de nuevo"
        >
          <RotateCw
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}
          />
        </button>
      </div>

      <div className="mt-4" role="status" aria-live="polite">
        {state.kind === 'loading' && (
          <p className="flex items-center gap-2 text-[13px] text-text-secondary">
            <LoaderCircle
              size={16}
              strokeWidth={1.5}
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
            Comprobando API…
          </p>
        )}

        {state.kind === 'error' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="size-2 rounded-full bg-danger" aria-hidden="true" />
              <span className="text-sm font-medium text-text-primary">Sin conexión con la API</span>
            </div>
            <p className="text-xs leading-relaxed text-text-secondary">
              {state.message} Verifica que el backend esté activo en{' '}
              <code className="code">{API_BASE_URL}</code>.
            </p>
          </div>
        )}

        {state.kind === 'success' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span
                className={`size-2 rounded-full ${
                  state.data.status === 'ok' ? 'bg-success' : 'bg-warning'
                }`}
                aria-hidden="true"
              />
              <span className="text-sm font-medium text-text-primary">
                {state.data.status === 'ok' ? 'Operativa' : 'Operativa con advertencias'}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-text-muted">Servicio</dt>
                <dd className="mt-0.5 font-mono text-text-primary">{state.data.service}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Versión</dt>
                <dd className="mt-0.5 tabular-nums text-text-primary">{state.data.version}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Base de datos</dt>
                <dd className="mt-0.5 text-text-primary">
                  {state.data.database === 'up' ? 'Disponible' : 'No disponible'}
                </dd>
              </div>
              <div>
                <dt className="text-text-muted">Última comprobación</dt>
                <dd className="mt-0.5 tabular-nums text-text-primary">
                  {formatTime(state.data.timestamp)}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
