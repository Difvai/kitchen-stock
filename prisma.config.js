import { defineConfig } from 'prisma/config';
import { databaseUrl } from './backend/db/database-url.js';

export default defineConfig({
  schema: 'backend/prisma/schema.prisma',
  migrations: { path: 'backend/prisma/migrations' },
  datasource: { url: databaseUrl },
});
