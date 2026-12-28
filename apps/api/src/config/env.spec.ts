import { validateEnv } from './env.js';

describe('validateEnv', () => {
  it('applies local-first defaults', () => {
    const config = validateEnv({});
    expect(config.API_PORT).toBe(3001);
    expect(config.WEB_URL).toBe('http://localhost:3000');
    expect(config.OLLAMA_BASE_URL).toBe('http://127.0.0.1:11434');
    expect(config.OLLAMA_MODEL).toBe('qwen3.5:4b');
    expect(config.OLLAMA_REQUEST_TIMEOUT_MS).toBe(120000);
    expect(config.DATABASE_URL).toBe('file:./prisma/dev.db');
  });

  it('rejects the observed Ollama PID as a port', () => {
    expect(() => validateEnv({ OLLAMA_BASE_URL: 'http://127.0.0.1:25000' })).toThrow(/25000/);
  });

  it('rejects invalid ports and URLs with clear messages', () => {
    expect(() => validateEnv({ API_PORT: 'abc' })).toThrow(/API_PORT/);
    expect(() => validateEnv({ OLLAMA_BASE_URL: 'not-a-url' })).toThrow(/OLLAMA_BASE_URL/);
    expect(() => validateEnv({ WEB_URL: 'ftp://localhost:3000' })).toThrow(/WEB_URL/);
  });

  it('requires a custom internal token in production', () => {
    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(/INTERNAL_API_TOKEN/);
    const config = validateEnv({
      NODE_ENV: 'production',
      INTERNAL_API_TOKEN: 'a-long-production-token',
    });
    expect(config.NODE_ENV).toBe('production');
  });

  it('normalizes URLs without trailing slash', () => {
    const config = validateEnv({ OLLAMA_BASE_URL: 'http://127.0.0.1:11434/' });
    expect(config.OLLAMA_BASE_URL).toBe('http://127.0.0.1:11434');
  });
});
