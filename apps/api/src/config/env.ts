const DEFAULT_INTERNAL_TOKEN = 'matchmind-local-dev-token';

type RawEnv = Record<string, unknown>;

function readString(raw: RawEnv, key: string, fallback?: string): string {
  const value = raw[key];
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  if (fallback !== undefined) {
    return fallback;
  }
  throw new Error(`Configuración inválida: falta la variable ${key}.`);
}

function readInt(raw: RawEnv, key: string, fallback: number, min: number, max: number): number {
  const value = raw[key];
  const parsed = value === undefined || value === '' ? fallback : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(
      `Configuración inválida: ${key} debe ser un entero entre ${min} y ${max} (recibido: ${String(value)}).`,
    );
  }
  return parsed;
}

function readUrl(raw: RawEnv, key: string, fallback: string): string {
  const value = readString(raw, key, fallback);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Configuración inválida: ${key} debe ser una URL válida (recibido: ${value}).`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Configuración inválida: ${key} debe usar http o https.`);
  }
  return url.toString().replace(/\/$/, '');
}

export interface AppEnvironment {
  NODE_ENV: 'development' | 'test' | 'production';
  API_PORT: number;
  WEB_URL: string;
  DATABASE_URL: string;
  OLLAMA_BASE_URL: string;
  OLLAMA_MODEL: string;
  OLLAMA_REQUEST_TIMEOUT_MS: number;
  OLLAMA_KEEP_ALIVE: string;
  INGESTION_USER_AGENT: string;
  INTERNAL_API_TOKEN: string;
  ANALYTICS_PYTHON?: string;
  MATCHMIND_API_URL: string;
  OPENFOOTBALL_BASE_URL?: string;
}

/**
 * Valida y normaliza las variables de entorno al iniciar la API.
 * Los errores se lanzan con mensajes comprensibles y sin exponer secretos.
 */
export function validateEnv(raw: RawEnv): AppEnvironment {
  const nodeEnv = readString(raw, 'NODE_ENV', 'development');
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error(
      `Configuración inválida: NODE_ENV debe ser development, test o production (recibido: ${nodeEnv}).`,
    );
  }
  const environment = nodeEnv as AppEnvironment['NODE_ENV'];

  const apiPort = readInt(raw, 'API_PORT', 3001, 1, 65535);
  const webUrl = readUrl(raw, 'WEB_URL', readString(raw, 'CORS_ORIGIN', 'http://localhost:3000'));
  const databaseUrl = readString(raw, 'DATABASE_URL', 'file:./prisma/dev.db');
  if (!databaseUrl.startsWith('file:') && !databaseUrl.startsWith('postgres')) {
    throw new Error(
      'Configuración inválida: DATABASE_URL debe ser una URL SQLite (file:...) o PostgreSQL.',
    );
  }

  const ollamaBaseUrl = readUrl(raw, 'OLLAMA_BASE_URL', 'http://127.0.0.1:11434');
  if (/[:/]25000(?:[/]|$)/.test(ollamaBaseUrl)) {
    throw new Error(
      'Configuración inválida: OLLAMA_BASE_URL no debe usar el puerto 25000; ese número fue un PID de ollama.exe, no un puerto.',
    );
  }
  const ollamaModel = readString(raw, 'OLLAMA_MODEL', 'qwen3.5:4b');
  const ollamaRequestTimeoutMs = readInt(
    raw,
    'OLLAMA_REQUEST_TIMEOUT_MS',
    120000,
    1000,
    600000,
  );
  const ollamaKeepAlive = readString(raw, 'OLLAMA_KEEP_ALIVE', '5m');
  const ingestionUserAgent = readString(
    raw,
    'INGESTION_USER_AGENT',
    'MatchMind/0.1 (local development)',
  );

  const configuredToken = readString(raw, 'INTERNAL_API_TOKEN', DEFAULT_INTERNAL_TOKEN);
  if (environment === 'production' && configuredToken === DEFAULT_INTERNAL_TOKEN) {
    throw new Error(
      'Configuración inválida: en producción debes definir INTERNAL_API_TOKEN con un valor propio.',
    );
  }
  if (configuredToken.length < 16) {
    throw new Error('Configuración inválida: INTERNAL_API_TOKEN debe tener al menos 16 caracteres.');
  }

  const apiUrl = readUrl(
    raw,
    'MATCHMIND_API_URL',
    `http://127.0.0.1:${apiPort}`,
  );

  const analyticsPython = raw.ANALYTICS_PYTHON;
  const normalized: AppEnvironment = {
    NODE_ENV: environment,
    API_PORT: apiPort,
    WEB_URL: webUrl,
    DATABASE_URL: databaseUrl,
    OLLAMA_BASE_URL: ollamaBaseUrl,
    OLLAMA_MODEL: ollamaModel,
    OLLAMA_REQUEST_TIMEOUT_MS: ollamaRequestTimeoutMs,
    OLLAMA_KEEP_ALIVE: ollamaKeepAlive,
    INGESTION_USER_AGENT: ingestionUserAgent,
    INTERNAL_API_TOKEN: configuredToken,
    MATCHMIND_API_URL: apiUrl,
  };

  if (typeof analyticsPython === 'string' && analyticsPython.trim().length > 0) {
    normalized.ANALYTICS_PYTHON = analyticsPython.trim();
  }

  const openFootballBaseUrl = raw.OPENFOOTBALL_BASE_URL;
  if (typeof openFootballBaseUrl === 'string' && openFootballBaseUrl.trim().length > 0) {
    normalized.OPENFOOTBALL_BASE_URL = openFootballBaseUrl.trim().replace(/\/$/, '');
  }

  return normalized;
}
