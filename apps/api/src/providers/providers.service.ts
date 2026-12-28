import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  ProviderCheckResponse,
  ProviderDescriptor,
  ProviderItem,
  ProviderListResponse,
} from '@matchmind/shared-types';
import type { Prisma } from '../generated/prisma/client.js';
import { AnalyticsRunnerService } from '../common/services/analytics-runner.service.js';
import { PrismaService } from '../database/prisma.service.js';

const MANIFEST_TTL_MS = 60_000;

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);
  private cache: { expiresAt: number; descriptors: ProviderDescriptor[] } | null = null;
  private pending: Promise<ProviderDescriptor[]> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly analyticsRunner: AnalyticsRunnerService,
  ) {}

  private parseJsonOutput<T>(stdout: string, context: string): T {
    const trimmed = stdout.trim();
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start === -1 || end === -1 || end < start) {
      throw new BadGatewayException({
        code: 'PROVIDER_MANIFEST_UNAVAILABLE',
        message: `El motor de analítica no devolvió JSON válido al ${context}.`,
      });
    }
    try {
      return JSON.parse(trimmed.slice(start, end + 1)) as T;
    } catch (error) {
      this.logger.error(
        `No se pudo interpretar la salida del motor (${context}): ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new BadGatewayException({
        code: 'PROVIDER_MANIFEST_INVALID',
        message: `La salida del motor de analítica al ${context} no es JSON válido.`,
      });
    }
  }

  async listDescriptors(force = false): Promise<ProviderDescriptor[]> {
    if (!force && this.cache && this.cache.expiresAt > Date.now()) {
      return this.cache.descriptors;
    }
    if (this.pending) return this.pending;

    this.pending = (async () => {
      const result = await this.analyticsRunner.runAnalytics(
        ['-m', 'matchmind.cli', 'providers'],
        { timeoutMs: 20_000 },
      );
      if (result.exitCode !== 0) {
        this.logger.warn(
          `Fallo listando proveedores (código ${String(result.exitCode)}): ${result.stderr.slice(-400)}`,
        );
        throw new BadGatewayException({
          code: 'PROVIDER_MANIFEST_UNAVAILABLE',
          message:
            'No se pudo consultar el manifiesto de proveedores del motor analítico. Verifica el entorno Python.',
        });
      }
      const parsed = this.parseJsonOutput<{ providers?: ProviderDescriptor[] }>(
        result.stdout,
        'listar proveedores',
      );
      const descriptors = Array.isArray(parsed.providers) ? parsed.providers : [];
      this.cache = {
        expiresAt: Date.now() + MANIFEST_TTL_MS,
        descriptors,
      };
      return descriptors;
    })();

    try {
      return await this.pending;
    } finally {
      this.pending = null;
    }
  }

  async getDescriptor(key: string): Promise<ProviderDescriptor> {
    const descriptors = await this.listDescriptors();
    const descriptor = descriptors.find((item) => item.key === key);
    if (!descriptor) {
      throw new NotFoundException({
        code: 'PROVIDER_NOT_FOUND',
        message: `Proveedor no implementado: ${key}.`,
      });
    }
    return descriptor;
  }

  /** Crea o actualiza la fila Provider con metadatos no secretos del manifiesto. */
  async registerDescriptor(descriptor: ProviderDescriptor) {
    const common = {
      name: descriptor.name,
      kind: descriptor.kind,
      description: descriptor.description,
      homepageUrl: descriptor.homepageUrl,
      license: descriptor.licenseName,
      termsUrl: descriptor.termsUrl ?? descriptor.homepageUrl,
      commercialUseAllowed: descriptor.commercialUseAllowed,
      mlTrainingAllowed: descriptor.mlTrainingAllowed,
      redistributionAllowed: descriptor.redistributionAllowed,
      decision: descriptor.decision,
      isActive: descriptor.configured,
    };
    return this.prisma.provider.upsert({
      where: { key: descriptor.key },
      create: { key: descriptor.key, ...common },
      update: common,
    });
  }

  async list(): Promise<ProviderListResponse> {
    const [descriptors, dbProviders] = await Promise.all([
      this.listDescriptors(),
      this.prisma.provider.findMany({ orderBy: { key: 'asc' } }),
    ]);
    const byKey = new Map(dbProviders.map((provider) => [provider.key, provider]));
    const items: ProviderItem[] = descriptors.map((descriptor) => {
      const db = byKey.get(descriptor.key);
      return {
        ...descriptor,
        dbRegistered: db !== undefined,
        enabled: descriptor.configured && db?.isActive !== false,
        lastCheckedAt: db?.lastCheckedAt?.toISOString() ?? null,
        lastCheckOk: db?.lastCheckOk ?? null,
        lastCheckMessage: db?.lastCheckMessage ?? null,
      };
    });
    return { items };
  }

  async check(key: string): Promise<ProviderCheckResponse> {
    const descriptor = await this.getDescriptor(key);
    const result = await this.analyticsRunner.runAnalytics(
      ['-m', 'matchmind.cli', 'check', '--provider', key],
      { timeoutMs: 30_000 },
    );
    let parsed: ProviderCheckResponse | null;
    try {
      parsed = this.parseJsonOutput<ProviderCheckResponse>(result.stdout, 'comprobar proveedor');
    } catch {
      parsed = null;
    }

    const checkedAt = new Date();
    const ok = parsed?.ok === true;
    const response: ProviderCheckResponse = {
      provider: parsed?.provider ?? key,
      ok,
      checkedAt: parsed?.checkedAt ?? checkedAt.toISOString(),
      message:
        parsed?.message ??
        `El proveedor no respondió como se esperaba (código de salida ${String(result.exitCode)}).`,
      ...(parsed?.code ? { code: parsed.code } : {}),
      ...(parsed?.retryable !== undefined ? { retryable: parsed.retryable } : {}),
      ...(parsed?.url ? { url: parsed.url } : {}),
      ...(parsed?.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed?.contentLength !== undefined ? { contentLength: parsed.contentLength } : {}),
    };

    await this.registerDescriptor(descriptor);
    await this.prisma.provider.update({
      where: { key },
      data: {
        lastCheckedAt: checkedAt,
        lastCheckOk: ok,
        lastCheckMessage: response.message.slice(0, 500),
      },
    });
    return response;
  }

  /** Serializa metadatos del proveedor para almacenarlos en ProviderMapping. */
  static mappingMetadata(value: Record<string, unknown>): Prisma.InputJsonValue {
    return value as Prisma.InputJsonValue;
  }
}
