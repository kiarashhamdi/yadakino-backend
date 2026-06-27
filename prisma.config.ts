// Prisma 7 moved the database URL and migration config out of schema.prisma
// into this file. The `import 'dotenv/config'` is mandatory — Prisma 7 no
// longer auto-loads .env files for CLI commands like migrate and generate.
import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
  },
});
