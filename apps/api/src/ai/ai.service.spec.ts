import { ConflictException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { AiService } from './ai.service.js';

function createOllama(overrides: Record<string, unknown> = {}) {
  return {
    baseUrl: 'http://127.0.0.1:11434',
    configuredModel: 'qwen3.5:4b',
    checkHealth: vi.fn().mockResolvedValue({ available: true, latencyMs: 12, error: null }),
    listModels: vi.fn().mockResolvedValue([
      { name: 'qwen3.5:4b', size: 1, modifiedAt: null, parameterSize: '4B', quantization: null },
    ]),
    chat: vi.fn(),
    explainMatchAnalysis: vi.fn(),
    ...overrides,
  };
}

function createPrisma(overrides: Record<string, unknown> = {}) {
  return {
    analysisJob: { findUnique: vi.fn() },
    aiExplanation: { create: vi.fn() },
    ...overrides,
  };
}

describe('AiService', () => {
  it('reports Ollama offline with a recoverable message when unreachable', async () => {
    const ollama = createOllama({
      checkHealth: vi.fn().mockResolvedValue({
        available: false,
        latencyMs: null,
        error: 'No se pudo conectar con Ollama.',
      }),
    });
    const service = new AiService(ollama as never, createPrisma() as never);

    const status = await service.getStatus();

    expect(status.status).toBe('offline');
    expect(status.available).toBe(false);
    expect(status.pullCommand).toBeNull();
    expect(status.message).toContain('El resto de MatchMind sigue funcionando');
  });

  it('reports model_missing with the manual pull command when Ollama lacks the model', async () => {
    const ollama = createOllama({ listModels: vi.fn().mockResolvedValue([]) });
    const service = new AiService(ollama as never, createPrisma() as never);

    const status = await service.getStatus();

    expect(status.status).toBe('model_missing');
    expect(status.available).toBe(true);
    expect(status.pullCommand).toBe('ollama pull qwen3.5:4b');
  });

  it('reports ready when Ollama and the configured model are available', async () => {
    const service = new AiService(createOllama() as never, createPrisma() as never);

    const status = await service.getStatus();

    expect(status.status).toBe('ready');
    expect(status.modelAvailable).toBe(true);
    expect(status.models).toHaveLength(1);
  });

  it('validates chat requests before calling Ollama', async () => {
    const ollama = createOllama();
    const service = new AiService(ollama as never, createPrisma() as never);

    await expect(service.chat({ messages: [{ role: 'assistant', content: 'hola' }] })).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(ollama.chat).not.toHaveBeenCalled();
  });

  it('maps Ollama errors in chat to 503 responses', async () => {
    const { OllamaError } = await import('./ollama.service.js');
    const ollama = createOllama({
      chat: vi.fn().mockRejectedValue(new OllamaError('OLLAMA_TIMEOUT', 'timeout')),
    });
    const service = new AiService(ollama as never, createPrisma() as never);

    await expect(
      service.chat({ messages: [{ role: 'user', content: '¿Qué es xG?' }] }),
    ).rejects.toMatchObject({ status: 503 });
  });

  it('throws 404 when explaining a missing analysis job', async () => {
    const prisma = createPrisma();
    prisma.analysisJob.findUnique.mockResolvedValue(null);
    const service = new AiService(createOllama() as never, prisma as never);

    await expect(service.explainAnalysis('job_missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('throws 409 when the analysis has not succeeded', async () => {
    const prisma = createPrisma();
    prisma.analysisJob.findUnique.mockResolvedValue({
      id: 'job_1',
      status: 'RUNNING',
      fixture: {},
      prediction: null,
    });
    const service = new AiService(createOllama() as never, prisma as never);

    await expect(service.explainAnalysis('job_1')).rejects.toBeInstanceOf(ConflictException);
  });

  it('returns 503 with the pull command when Ollama lacks the model for explanations', async () => {
    const prisma = createPrisma();
    prisma.analysisJob.findUnique.mockResolvedValue({
      id: 'job_1',
      status: 'SUCCEEDED',
      contractVersion: '1.0',
      jobType: 'match_analysis',
      predictionCutoff: new Date('2026-01-01T00:00:00Z'),
      resultPayload: { probabilities: { homeWin: 0.5, draw: 0.25, awayWin: 0.25 } },
      fixture: {
        id: 'fx_1',
        scheduledAt: new Date('2026-01-02T00:00:00Z'),
        competition: { id: 'c', name: 'PL', country: 'England', type: 'LEAGUE' },
        season: { id: 's', label: '2025-26' },
        homeTeam: { id: 'h', name: 'Home' },
        awayTeam: { id: 'a', name: 'Away' },
      },
      prediction: null,
    });
    const ollama = createOllama({ listModels: vi.fn().mockResolvedValue([]) });
    const service = new AiService(ollama as never, prisma as never);

    try {
      await service.explainAnalysis('job_1');
      throw new Error('Expected explainAnalysis to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException);
      const response = (error as ServiceUnavailableException).getResponse() as {
        code?: string;
        details?: Array<{ pullCommand?: string }>;
      };
      expect(response.code).toBe('OLLAMA_MODEL_MISSING');
      expect(response.details?.[0]?.pullCommand).toBe('ollama pull qwen3.5:4b');
    }
    expect(ollama.explainMatchAnalysis).not.toHaveBeenCalled();
  });
});
