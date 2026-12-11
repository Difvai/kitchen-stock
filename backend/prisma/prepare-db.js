import { prisma } from '../db/client.js';

try {
  // Open the file before Prisma Migrate runs, including on the first launch.
  await prisma.$connect();
} finally {
  await prisma.$disconnect();
}
