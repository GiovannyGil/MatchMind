'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bot,
  BrainCircuit,
  LoaderCircle,
  MessageSquare,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AiChatMessage,
  AiChatResponse,
  AiExplanationResponse,
  AnalysisJobDetail,
  AnalysisJobSummary,
} from '@matchmind/shared-types';
import { ExplanationView } from '@/components/ai/explanation-view';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Panel } from '@/components/ui/panel';
import { ErrorBanner, InfoNote, LoadingBlock } from '@/components/ui/states';
import { StatusBadge, ToneBadge } from '@/components/ui/status-badge';
import { useAiStatus, useAnalysisJob, useAnalysisJobs } from '@/lib/queries';
import { ApiError, apiPost } from '@/services/api';
import { formatDateTime, formatDuration, formatPercent } from '@/lib/format';

function extractPullCommand(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null;
  for (const detail of error.details) {
    if (
      typeof detail === 'object' &&
      detail !== null &&
      'pullCommand' in detail &&
      typeof (detail as { pullCommand?: unknown }).pullCommand === 'string'
    ) {
      return (detail as { pullCommand: string }).pullCommand;
    }
  }
  return null;
}

function PullCommandNote({ command }: { command: string }) {
  return (
    <p className="inset px-3 py-2.5 text-xs leading-relaxed text-text-secondary">
      Ollama está activo pero falta el modelo. Instálalo manualmente con:{' '}
      <code className="code">{command}</code>
    </p>
  );
}

function AnalysisExplanationPanel({ analysisId }: { analysisId: string }) {
  const queryClient = useQueryClient();
  const job = useAnalysisJob(analysisId);
  const [explainError, setExplainError] = useState<unknown>(null);

  const explain = useMutation({
    mutationFn: () => apiPost<AiExplanationResponse>(`ai/analyses/${analysisId}/explanation`),
    onSuccess: () => {
      setExplainError(null);
      void queryClient.invalidateQueries({ queryKey: ['analysis-job', analysisId] });
      void queryClient.invalidateQueries({ queryKey: ['analysis-jobs'] });
      if (job.data?.predictionId) {
        void queryClient.invalidateQueries({ queryKey: ['prediction', job.data.predictionId] });
      }
    },
    onError: (error) => setExplainError(error),
  });

  if (job.isLoading) return <LoadingBlock label="Cargando análisis…" />;
  if (job.isError) {
    return (
      <ErrorBanner
        error={job.error}
        onRetry={() => void job.refetch()}
        title="No se pudo cargar el análisis"
      />
    );
  }
  if (!job.data) return null;
  const data: AnalysisJobDetail = job.data;
  const result = data.resultPayload;
  const pullCommand = extractPullCommand(explainError);

  return (
    <div className="space-y-4">
      <div className="inset p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium leading-snug text-text-primary">
              {data.fixture
                ? `${data.fixture.homeTeam.name} vs ${data.fixture.awayTeam.name}`
                : data.id}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {data.fixture
                ? `${data.fixture.competition.name} · ${data.fixture.season.label} · ${formatDateTime(data.fixture.scheduledAt)}`
                : data.id}
            </p>
          </div>
          <StatusBadge status={data.status} />
        </div>

        {data.fixture ? (
          <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span>Corte: {formatDateTime(data.predictionCutoff)}</span>
            <Link href={`/partidos?fixture=${data.fixture.id}`} className="link">
              Abrir en Partidos
            </Link>
            {data.predictionId ? (
              <Link href={`/predicciones?prediction=${data.predictionId}`} className="link">
                Ver predicción
              </Link>
            ) : null}
          </p>
        ) : null}

        {result ? (
          <dl className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-[10px] border border-border bg-surface p-2.5">
              <dt className="text-text-secondary">Local</dt>
              <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
                {formatPercent(result.probabilities.homeWin)}
              </dd>
            </div>
            <div className="rounded-[10px] border border-border bg-surface p-2.5">
              <dt className="text-text-secondary">Empate</dt>
              <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
                {formatPercent(result.probabilities.draw)}
              </dd>
            </div>
            <div className="rounded-[10px] border border-border bg-surface p-2.5">
              <dt className="text-text-secondary">Visitante</dt>
              <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-text-primary">
                {formatPercent(result.probabilities.awayWin)}
              </dd>
            </div>
            <div className="rounded-[10px] border border-border bg-surface p-2.5">
              <dt className="text-text-secondary">Calidad</dt>
              <dd className="mt-1 text-sm font-medium text-text-primary">
                {result.dataQuality.level}
              </dd>
            </div>
          </dl>
        ) : null}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <h3 className="text-sm font-medium text-text-primary">Explicación del análisis</h3>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            La IA redacta el contexto; las cifras se validan contra el resultado estadístico
            guardado.
          </p>
        </div>
        <button
          type="button"
          disabled={data.status !== 'SUCCEEDED' || explain.isPending}
          onClick={() => explain.mutate()}
          className="btn btn-primary shrink-0"
        >
          {explain.isPending ? (
            <RefreshCw
              size={15}
              strokeWidth={1.5}
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
          ) : (
            <Sparkles size={15} strokeWidth={1.5} aria-hidden="true" />
          )}
          {explain.isPending ? 'Generando explicación…' : 'Generar explicación'}
        </button>
      </div>

      {explainError ? (
        <div className="space-y-2">
          <ErrorBanner error={explainError} title="No se pudo generar la explicación con IA" />
          {pullCommand ? <PullCommandNote command={pullCommand} /> : null}
        </div>
      ) : null}

      {data.explanations.length === 0 ? (
        <p className="text-xs leading-relaxed text-text-secondary">
          Sin explicaciones guardadas para este análisis. Si Ollama está offline, el motor
          estadístico y las predicciones siguen funcionando sin cambios.
        </p>
      ) : (
        <div className="space-y-3">
          {data.explanations.map((explanation) => (
            <ExplanationView key={explanation.id} explanation={explanation} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AiAnalystView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedAnalysisId = searchParams.get('analysis');
  const aiStatus = useAiStatus();
  const jobs = useAnalysisJobs({ status: 'SUCCEEDED', pageSize: 25 });
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [chatError, setChatError] = useState<unknown>(null);
  const [lastMeta, setLastMeta] = useState<{ model: string; durationMs: number } | null>(null);

  const chatMutation = useMutation({
    mutationFn: (payload: AiChatMessage[]) =>
      apiPost<AiChatResponse>('ai/chat', { messages: payload }),
    onSuccess: (response, payload) => {
      setChatError(null);
      setMessages([...payload, { role: 'assistant', content: response.reply }]);
      setLastMeta({ model: response.model, durationMs: response.durationMs });
    },
    onError: (error, payload) => {
      setChatError(error);
      setMessages(payload);
    },
  });

  function sendMessage() {
    const content = input.trim();
    if (!content || chatMutation.isPending) return;
    const payload: AiChatMessage[] = [...messages, { role: 'user', content }];
    setInput('');
    setChatError(null);
    setMessages(payload);
    chatMutation.mutate(payload);
  }

  const status = aiStatus.data;
  const chatPullCommand = extractPullCommand(chatError);
  const atMessageLimit = messages.length >= 20;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analista IA"
        description="Explicaciones y consultas en lenguaje natural con un LLM local opcional. Los cálculos siempre provienen del motor estadístico."
        actions={
          <button
            type="button"
            onClick={() => void aiStatus.refetch()}
            className="btn btn-secondary"
          >
            <RefreshCw
              size={15}
              strokeWidth={1.5}
              aria-hidden="true"
              className={aiStatus.isFetching ? 'animate-spin motion-reduce:animate-none' : ''}
            />
            Comprobar Ollama
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div
          className={`min-w-0 space-y-6 ${selectedAnalysisId ? 'order-last lg:order-none' : ''}`}
        >
          <Panel title="Estado del proveedor local">
            {aiStatus.isLoading ? <LoadingBlock label="Comprobando Ollama…" /> : null}
            {aiStatus.isError ? (
              <ErrorBanner
                error={aiStatus.error}
                onRetry={() => void aiStatus.refetch()}
                title="No se pudo consultar el estado de IA"
              />
            ) : null}
            {status ? (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    status={
                      status.status === 'ready'
                        ? 'READY'
                        : status.status === 'model_missing'
                          ? 'MODEL_MISSING'
                          : 'OFFLINE'
                    }
                  />
                  <span className="break-all font-mono text-text-muted">{status.baseUrl}</span>
                </div>
                <p className="leading-relaxed text-text-secondary">{status.message}</p>
                {status.pullCommand ? (
                  <p className="inset px-3 py-2.5 leading-relaxed">
                    Comando manual: <code className="code">{status.pullCommand}</code>
                  </p>
                ) : null}
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <div>
                    <dt className="text-text-muted">Modelo configurado</dt>
                    <dd className="mt-0.5 break-all text-text-primary">{status.configuredModel}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Latencia</dt>
                    <dd className="mt-0.5 font-mono tabular-nums text-text-primary">
                      {status.latencyMs !== null ? `${status.latencyMs} ms` : '—'}
                    </dd>
                  </div>
                </dl>
                {status.models.length > 0 ? (
                  <div>
                    <p className="mb-1.5 text-text-muted">Modelos locales detectados</p>
                    <ul className="space-y-1">
                      {status.models.map((model) => (
                        <li
                          key={model.name}
                          className="flex items-center justify-between gap-2 rounded-[8px] border border-border bg-background/50 px-2.5 py-1.5"
                        >
                          <span className="truncate font-mono text-text-primary">
                            {model.name}
                          </span>
                          <span className="shrink-0 text-text-secondary">
                            {model.parameterSize ?? '—'}
                            {model.quantization ? ` · ${model.quantization}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="text-text-muted">
                  Última comprobación: {formatDateTime(status.checkedAt)}
                </p>
              </div>
            ) : null}
          </Panel>

          <Panel
            title="Análisis guardados"
            description="Elige un análisis completado para explicarlo."
            compact
          >
            {jobs.isLoading ? <LoadingBlock label="Cargando análisis…" /> : null}
            {jobs.isError ? (
              <ErrorBanner
                error={jobs.error}
                onRetry={() => void jobs.refetch()}
                title="No se pudieron cargar los análisis"
              />
            ) : null}
            {jobs.data && jobs.data.items.length === 0 ? (
              <EmptyState
                compact
                icon={BrainCircuit}
                title="Sin análisis completados"
                description="Ejecuta un análisis desde Partidos para poder explicarlo aquí."
              />
            ) : null}
            {jobs.data && jobs.data.items.length > 0 ? (
              <ul className="max-h-[360px] space-y-1 overflow-y-auto pr-1">
                {jobs.data.items.map((job: AnalysisJobSummary) => {
                  const active = selectedAnalysisId === job.id;
                  return (
                    <li key={job.id}>
                      <button
                        type="button"
                        onClick={() =>
                          router.replace(`/analista-ia?analysis=${encodeURIComponent(job.id)}`, {
                            scroll: false,
                          })
                        }
                        aria-current={active ? 'true' : undefined}
                        className={`w-full rounded-[10px] border p-2.5 text-left text-xs transition-colors ${
                          active
                            ? 'border-primary/40 bg-primary/8'
                            : 'border-transparent hover:bg-surface-elevated'
                        }`}
                      >
                        <span className="block text-[13px] font-medium leading-snug text-text-primary">
                          {job.fixture
                            ? `${job.fixture.homeTeam.name} vs ${job.fixture.awayTeam.name}`
                            : job.id}
                        </span>
                        <span className="mt-1 block text-text-secondary">
                          {job.fixture
                            ? `${job.fixture.competition.name} · ${formatDateTime(job.fixture.scheduledAt)}`
                            : formatDateTime(job.createdAt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </Panel>
        </div>

        <div
          className={`min-w-0 space-y-6 ${selectedAnalysisId ? 'order-first lg:order-none' : ''}`}
        >
          <Panel
            title="Explicar un análisis"
            description="Contexto estructurado del resultado guardado y validación de cifras citadas."
          >
            {selectedAnalysisId ? (
              <AnalysisExplanationPanel analysisId={selectedAnalysisId} />
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Selecciona un análisis"
                description="Elige uno de los análisis completados de la izquierda para generar o revisar su explicación con IA local."
              />
            )}
          </Panel>

          <Panel
            title="Chat de análisis futbolístico"
            description="Preguntas abiertas acotadas al dominio de MatchMind. El modelo no calcula ni modifica probabilidades."
            actions={
              messages.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setChatError(null);
                    setLastMeta(null);
                  }}
                  className="btn btn-secondary btn-sm"
                >
                  <Trash2 size={13} strokeWidth={1.5} aria-hidden="true" />
                  Limpiar
                </button>
              ) : null
            }
          >
            {messages.length === 0 ? (
              <EmptyState
                compact
                icon={MessageSquare}
                title="Empieza una conversación"
                description="Pregunta por conceptos de análisis, cómo interpretar una probabilidad o qué limitaciones tienen los datos importados."
              />
            ) : (
              <ul className="mb-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                {messages.map((message, index) => (
                  <li
                    key={`${message.role}-${index}`}
                    className={`flex gap-2.5 text-sm ${
                      message.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {message.role === 'assistant' ? (
                      <Bot
                        size={16}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="mt-1 shrink-0 text-primary"
                      />
                    ) : null}
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-[10px] px-3 py-2 text-xs leading-relaxed ${
                        message.role === 'user'
                          ? 'bg-primary/15 text-text-primary'
                          : 'inset text-text-primary'
                      }`}
                    >
                      {message.content}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {chatMutation.isPending ? (
              <p className="mb-3 flex items-center gap-2 text-xs text-text-secondary" role="status">
                <LoaderCircle
                  size={13}
                  strokeWidth={1.5}
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
                El modelo local está respondiendo…
              </p>
            ) : null}

            {chatError ? (
              <div className="mb-3 space-y-2">
                <ErrorBanner error={chatError} title="No se pudo completar el chat" />
                {chatPullCommand ? <PullCommandNote command={chatPullCommand} /> : null}
              </div>
            ) : null}

            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
            >
              <label htmlFor="ai-chat-input" className="sr-only">
                Mensaje para el analista IA
              </label>
              <textarea
                id="ai-chat-input"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={2}
                maxLength={4000}
                disabled={atMessageLimit}
                placeholder={
                  atMessageLimit
                    ? 'Límite de 20 mensajes alcanzado. Limpia la conversación para continuar.'
                    : 'Ej.: ¿Cómo debo interpretar la diferencia entre la matriz y Monte Carlo?'
                }
                className="textarea min-h-16 min-w-0 flex-1 resize-y disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={chatMutation.isPending || input.trim().length === 0 || atMessageLimit}
                className="btn btn-primary shrink-0"
              >
                <Send size={15} strokeWidth={1.5} aria-hidden="true" />
                Enviar
              </button>
            </form>
            {lastMeta ? (
              <p className="mt-2 text-xs text-text-muted">
                Última respuesta: {lastMeta.model} · {formatDuration(lastMeta.durationMs)}
              </p>
            ) : null}
          </Panel>

          <InfoNote>
            <ToneBadge tone="neutral">Opcional</ToneBadge> Ollama corre en local. Si está apagado o
            falta el modelo, MatchMind sigue operativo: solo se deshabilitan el chat y las
            explicaciones, y se muestra el comando manual para instalar el modelo.
          </InfoNote>
        </div>
      </div>
    </div>
  );
}
