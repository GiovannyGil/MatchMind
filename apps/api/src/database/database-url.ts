import path from 'node:path';

/**
 * Prisma CLI resolves relative file URLs from the API package directory.
 * Runtime resolves the same value from the process working directory (apps/api).
 */
export function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
  if (raw.startsWith('file:./') || raw.startsWith('file:../')) {
    return `file:${path.resolve(process.cwd(), raw.slice('file:'.length))}`;
  }
  return raw;
}
