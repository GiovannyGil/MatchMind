import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

const appDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(appDir, '../../.env'), quiet: true });
dotenv.config({ path: path.resolve(appDir, '.env'), override: true, quiet: true });

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
  if (raw.startsWith('file:./') || raw.startsWith('file:../')) {
    return `file:${path.resolve(appDir, raw.slice('file:'.length))}`;
  }
  return raw;
}

export default defineConfig({
  schema: path.join(appDir, 'prisma/schema.prisma'),
  migrations: {
    path: path.join(appDir, 'prisma/migrations'),
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
});
