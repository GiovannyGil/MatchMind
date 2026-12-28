import { ConfigService } from '@nestjs/config';
import { OllamaError, OllamaService } from './ollama.service.js';

function createService(overrides: Record<string, unknown> = {}): OllamaService {
  const values: Record<string, unknown> = {
    OLLAMA_BASE_URL: 'http://127.0.0.1:11434',
    OLLAMA_MODEL: 'qwen3.5:4b',
    OLLAMA_REQUEST_TIMEOUT_MS: 5000,
    OLLAMA_KEEP_ALIVE: '5m',
    ...overrides,
  };
  const config = {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
  return new OllamaService(config as never);
}

describe('OllamaService', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unavailable instead of throwing when Ollama is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED')));
    const service = createService();

    const health = await service.checkHealth();

    expect(health.available).toBe(false);
    expect(health.latencyMs).toBeNull();
    expect(health.error).toContain('No se pudo conectar con Ollama');
  });

  it('returns available health and model list when Ollama responds', async () => {
    const fetchMock = vi.fn().mockImplementation(
      () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              models: [
                {
                  name: 'qwen3.5:4b',
                  size: 2500000000,
                  modified_at: '2026-01-01T00:00:00Z',
                  details: { parameter_size: '4B', quantization_level: 'Q4_K_M' },
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const service = createService();

    const health = await service.checkHealth();
    const models = await service.listModels();

    expect(health.available).toBe(true);
    expect(models).toHaveLength(1);
    expect(models[0]).toMatchObject({
      name: 'qwen3.5:4b',
      parameterSize: '4B',
      quantization: 'Q4_K_M',
    });
  });

  it('throws an OllamaError with the upstream status when Ollama rejects a request', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'model not found' }), { status: 404 }),
      ),
    );
    const service = createService();

    await expect(service.chat([{ role: 'user', content: 'hola' }])).rejects.toMatchObject({
      name: 'OllamaError',
      code: 'OLLAMA_BAD_RESPONSE',
    });
  });

  it('sends non-streaming requests without thinking to the configured model', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          model: 'qwen3.5:4b',
          message: { role: 'assistant', content: ' respuesta ' },
          total_duration: 2_000_000,
          prompt_eval_count: 10,
          eval_count: 5,
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const service = createService();

    const result = await service.chat([{ role: 'user', content: 'hola' }]);

    expect(result.content).toBe('respuesta');
    expect(result.durationMs).toBe(2);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:11434/api/chat',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body).toMatchObject({ model: 'qwen3.5:4b', stream: false, think: false });
  });

  it('maps aborted requests to OLLAMA_UNAVAILABLE', async () => {
    const controller = new AbortController();
    controller.abort();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(Object.assign(new Error('aborted'), { name: 'AbortError' })),
    );
    const service = createService();

    await expect(
      service.chat([{ role: 'user', content: 'hola' }], { signal: controller.signal }),
    ).rejects.toBeInstanceOf(OllamaError);
  });
});
