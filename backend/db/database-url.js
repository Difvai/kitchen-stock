import { fileURLToPath } from 'node:url';

const localDb = fileURLToPath(new URL('../prisma/dev.db', import.meta.url));

export const databaseUrl = process.env.DATABASE_URL ?? `file:${localDb}`;
