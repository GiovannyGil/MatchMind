export type AiServiceState = 'ready' | 'model_missing' | 'offline';

export interface OllamaModelInfo {
  name: string;
  size: number | null;
  modifiedAt: string | null;
  parameterSize: string | null;
  quantization: string | null;
}

export interface AiStatusResponse {
  provider: 'ollama';
  baseUrl: string;
  status: AiServiceState;
  available: boolean;
  configuredModel: string;
  modelAvailable: boolean;
  models: OllamaModelInfo[];
  checkedAt: string;
  latencyMs: number | null;
  message: string;
  pullCommand: string | null;
}

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiChatRequest {
  messages: AiChatMessage[];
}

export interface AiChatResponse {
  reply: string;
  model: string;
  durationMs: number;
  warnings: string[];
}
