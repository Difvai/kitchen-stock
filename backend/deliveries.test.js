import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';

test('delivery records an active employee once and rejects inactive or missing employees', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'kitchen-stock-delivery-'));
  const file = join(dir, 'test.db');
  let prisma;
  t.after(async () => {
    await prisma?.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = new Database(file);
  try {
    const migrations = new URL('./prisma/migrations/', import.meta.url);
    const folders = readdirSync(migrations, { withFileTypes: true })
      .filter(item => item.isDirectory())
      .map(item => item.name).sort();
    for (const entry of folders) {
      db.exec(readFileSync(new URL(entry + '/migration.sql', migrations), 'utf8'));
    }
  } finally {
    db.close();
  }

  // The Prisma singleton reads DATABASE_URL on import. Never use the developer's database.
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = 'file:' + file;
  t.after(() => {
    if (previous == null) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  });
  const { databaseUrl } = await import('./db/database-url.js');
  assert.equal(databaseUrl, 'file:' + file);
  ({ prisma } = await import('./db/client.js'));
  const { createDelivery } = await import('./services/deliveries.js');
  const product = await prisma.product.create({ data: { name: 'Рис', unit: 'g' } });
  const employee = await prisma.employee.create({ data: { name: 'Анна' } });
  const input = {
    productId: product.id, quantity: 500, employeeId: employee.id,
    receivedDate: '2026-12-14', expiryDate: '2027-01-15'
  };
  const batch = await createDelivery(input);
  assert.equal(batch.quantityRemaining, 500);

  await prisma.employee.update({ where: { id: employee.id }, data: { isActive: false } });
  await assert.rejects(createDelivery(input), { status: 409, code: 'EMPLOYEE_INACTIVE' });
  await assert.rejects(createDelivery({ ...input, employeeId: employee.id + 1 }), { status: 404 });

  assert.equal(await prisma.batch.count(), 1);
  const operations = await prisma.operation.findMany({ include: { movements: true } });
  assert.equal(operations.length, 1);
  assert.equal(operations[0].type, 'delivery');
  assert.equal(operations[0].employeeId, employee.id);
  assert.equal(operations[0].movements.length, 1);
  assert.equal(operations[0].movements[0].batchId, batch.id);
  assert.equal(operations[0].movements[0].quantityChange, 500);
});
