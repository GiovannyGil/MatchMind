pnpm install
Copy-Item .env.example .env
pnpm --filter @matchmind/api exec prisma migrate deploy
pnpm dev   # web :3000 · api :3001