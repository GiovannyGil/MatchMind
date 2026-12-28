import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { resolveFromRepoRoot } from '../../config/paths.js';
import type { AppEnvironment } from '../../config/env.js';

export interface RunCommandOptions {
  timeoutMs?: number;
  cwd?: string;
  env?: Record<string, string>;
}

export interface CommandResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

interface SpawnTaskOptions extends RunCommandOptions {
  onExit?: (result: CommandResult) => void;
}

const OUTPUT_LIMIT = 200_000;

@Injectable()
export class AnalyticsRunnerService {
  private readonly logger = new Logger(AnalyticsRunnerService.name);
  private readonly children = new Set<ChildProcess>();

  constructor(private readonly config: ConfigService<AppEnvironment, true>) {}

  resolvePythonExecutable(): string {
    const configured = this.config.get('ANALYTICS_PYTHON', { infer: true });
    if (configured) return configured;

    const analyticsDir = resolveFromRepoRoot('apps', 'analytics');
    const candidates =
      process.platform === 'win32'
        ? [path.join(analyticsDir, '.venv', 'Scripts', 'python.exe')]
        : [path.join(analyticsDir, '.venv', 'bin', 'python')];

    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) return candidate;
    }
    return 'python';
  }

  private buildEnv(extra?: Record<string, string>): NodeJS.ProcessEnv {
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      PYTHONUNBUFFERED: '1',
      PYTHONIOENCODING: 'utf-8',
      MATCHMIND_API_URL: this.config.get('MATCHMIND_API_URL', { infer: true }),
      INTERNAL_API_TOKEN: this.config.get('INTERNAL_API_TOKEN', { infer: true }),
      INGESTION_USER_AGENT: this.config.get('INGESTION_USER_AGENT', { infer: true }),
      OLLAMA_BASE_URL: this.config.get('OLLAMA_BASE_URL', { infer: true }),
    };
    const openFootballBaseUrl = this.config.get('OPENFOOTBALL_BASE_URL', { infer: true });
    if (openFootballBaseUrl) env.OPENFOOTBALL_BASE_URL = openFootballBaseUrl;
    return { ...env, ...extra };
  }

  /** Runs a Python module synchronously (bounded by timeout) and returns captured output. */
  runAnalytics(args: string[], options: RunCommandOptions = {}): Promise<CommandResult> {
    const python = this.resolvePythonExecutable();
    const cwd = options.cwd ?? resolveFromRepoRoot('apps', 'analytics');
    const timeoutMs = options.timeoutMs ?? 60_000;

    return new Promise((resolve) => {
      const child = spawn(python, args, {
        cwd,
        env: this.buildEnv(options.env),
        windowsHide: true,
      });
      this.children.add(child);

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, timeoutMs);

      child.stdout?.on('data', (chunk: Buffer) => {
        if (stdout.length < OUTPUT_LIMIT) stdout += chunk.toString('utf8');
      });
      child.stderr?.on('data', (chunk: Buffer) => {
        if (stderr.length < OUTPUT_LIMIT) stderr += chunk.toString('utf8');
      });
      child.on('error', (error) => {
        clearTimeout(timer);
        this.children.delete(child);
        resolve({
          exitCode: null,
          stdout,
          stderr: `${stderr}${error.message}`,
          timedOut,
        });
      });
      child.on('close', (exitCode) => {
        clearTimeout(timer);
        this.children.delete(child);
        resolve({ exitCode, stdout, stderr, timedOut });
      });
    });
  }

  /** Starts a background Python task; the HTTP request never waits for it. */
  spawnAnalyticsTask(args: string[], options: SpawnTaskOptions = {}): void {
    const python = this.resolvePythonExecutable();
    const cwd = options.cwd ?? resolveFromRepoRoot('apps', 'analytics');

    const child = spawn(python, args, {
      cwd,
      env: this.buildEnv(options.env),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.children.add(child);

    let stdout = '';
    let stderr = '';
    const append = (target: 'stdout' | 'stderr', chunk: Buffer): void => {
      const text = chunk.toString('utf8');
      if (target === 'stdout') {
        if (stdout.length < OUTPUT_LIMIT) stdout += text;
      } else if (stderr.length < OUTPUT_LIMIT) {
        stderr += text;
      }
    };
    child.stdout?.on('data', (chunk: Buffer) => append('stdout', chunk));
    child.stderr?.on('data', (chunk: Buffer) => append('stderr', chunk));

    let timedOut = false;
    let timer: NodeJS.Timeout | undefined;
    if (options.timeoutMs) {
      timer = setTimeout(() => {
        timedOut = true;
        this.logger.warn(`Analytics task timed out after ${options.timeoutMs} ms: ${args.join(' ')}`);
        child.kill();
      }, options.timeoutMs);
    }

    const finish = (exitCode: number | null, spawnError?: Error): void => {
      if (timer) clearTimeout(timer);
      this.children.delete(child);
      if (spawnError) stderr = `${stderr}${spawnError.message}`;
      if (exitCode !== 0) {
        this.logger.warn(
          `Analytics task exited with code ${String(exitCode)}: ${args.join(' ')} :: ${stderr.slice(-300)} :: ${stdout.slice(-400)}`,
        );
      }
      options.onExit?.({ exitCode, stdout, stderr, timedOut });
    };

    child.on('error', (error) => finish(null, error));
    child.on('close', (exitCode) => finish(exitCode));
  }
}
