import fs from 'node:fs';
import path from 'node:path';

let cachedRepoRoot: string | null = null;

/** Finds the monorepo root by walking up until pnpm-workspace.yaml is found. */
export function findRepoRoot(startDir: string = process.cwd()): string {
  if (cachedRepoRoot) return cachedRepoRoot;

  let current = path.resolve(startDir);
  for (let depth = 0; depth < 8; depth += 1) {
    if (fs.existsSync(path.join(current, 'pnpm-workspace.yaml'))) {
      cachedRepoRoot = current;
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }

  cachedRepoRoot = path.resolve(startDir);
  return cachedRepoRoot;
}

export function resolveFromRepoRoot(...segments: string[]): string {
  return path.resolve(findRepoRoot(), ...segments);
}
