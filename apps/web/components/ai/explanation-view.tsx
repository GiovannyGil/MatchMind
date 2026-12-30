import { CheckCircle2, ShieldAlert } from 'lucide-react';
import type { AiExplanationResponse } from '@matchmind/shared-types';
import { ToneBadge } from '@/components/ui/status-badge';
import { formatDateTime, formatDuration } from '@/lib/format';

export function ExplanationView({ explanation }: { explanation: AiExplanationResponse }) {
  const validation = explanation.validation;

  return (
    <article className="inset space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
          <ToneBadge tone="info">{explanation.model}</ToneBadge>
          <span>{explanation.promptVersion}</span>
          <span>· {formatDateTime(explanation.createdAt)}</span>
          {explanation.durationMs !== null ? (
            <span>· {formatDuration(explanation.durationMs)}</span>
          ) : null}
        </div>
        {validation.valid ? (
          <ToneBadge tone="success">
            <CheckCircle2 size={12} strokeWidth={1.5} aria-hidden="true" />
            Cifras verificadas ({validation.checkedNumbers})
          </ToneBadge>
        ) : (
          <ToneBadge tone="warning">
            <ShieldAlert size={12} strokeWidth={1.5} aria-hidden="true" />
            Revisar cifras citadas
          </ToneBadge>
        )}
      </div>

      <div className="whitespace-pre-wrap text-sm leading-relaxed text-text-primary">
        {explanation.content}
      </div>

      {validation.warnings.length > 0 ? (
        <div className="rounded-[10px] border border-warning/30 bg-warning/8 p-3 text-xs text-text-primary">
          <p className="font-medium">Advertencias de validación</p>
          <p className="mt-1 leading-relaxed text-text-secondary">
            La explicación es texto generado por IA. Los valores oficiales son los del resultado
            estadístico guardado; prevalece siempre el cálculo matemático.
          </p>
          <ul className="mt-2 list-inside list-disc space-y-0.5 leading-relaxed text-text-secondary">
            {validation.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {explanation.sources.length > 0 ? (
        <details className="text-xs text-text-secondary">
          <summary className="cursor-pointer text-text-primary">Fuentes citadas</summary>
          <ul className="mt-2 space-y-1 leading-relaxed">
            {explanation.sources.map((source) => (
              <li key={`${source.providerKey}-${source.url ?? source.name}`}>
                {source.name} · {source.license ?? 'Licencia no indicada'}
                {source.url ? (
                  <>
                    {' · '}
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="link"
                    >
                      enlace
                    </a>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </article>
  );
}
