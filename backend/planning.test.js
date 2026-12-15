import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { makeForecast } from './planningForecast.js';

test('forecast counts eligible current and expected stock on the warehouse date', () => {
  const dishes = [{ id: 1, name: 'Рис', ingredients: [{ productId: 1, quantityPerPortion: 100 }] }];
  const batch = { productId: 1, expiryDate: '2026-12-15', quantityRemaining: 210 };
  const delivery = { arrivesAt: new Date('2026-12-15T21:15:00Z'),
    items: [{ productId: 1, expiryDate: '2026-12-16', quantity: 500 }] };
  const input = [delivery, { ...delivery, acceptedAt: new Date() }];
  assert.deepEqual(makeForecast(dishes, [batch], input, '2026-12-15', '2026-12-15').dishes[0],
    { id: 1, name: 'Рис', illustrationKey: undefined, current: 2, projected: 2 });
  const result = makeForecast(dishes, [batch], input, '2026-12-15', '2026-12-16');
  assert.equal(result.deliveryCount, 1);
  assert.equal(result.dishes[0].projected, 5);
});

test('planning API handles validation, forecast, atomic receipt and overlapping demo shifts', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'kitchen-planning-'));
  const file = join(dir, 'test.db');
  const db = new Database(file);
  const migrations = new URL('./prisma/migrations/', import.meta.url);
  try {
    for (const entry of readdirSync(migrations, { withFileTypes: true })
      .filter(item => item.isDirectory()).map(item => item.name).sort()) {
      db.exec(readFileSync(new URL(entry + '/migration.sql', migrations), 'utf8'));
    }
  } finally { db.close(); }
  process.env.DATABASE_URL = 'file:' + file;
  const { prisma } = await import('./db/client.js');
  const { createApp } = await import('./app.js');
  const { createPlanningRouter } = await import('./routes/planning.js');
  const app = createApp({ apiRoutes: createPlanningRouter(prisma, () => new Date('2026-12-15T11:00:00Z')) });
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await prisma.$disconnect();
    rmSync(dir, { recursive: true, force: true });
  });
  await once(server, 'listening');
  async function request(path, method = 'GET', body) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path,
      { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    return { status: response.status, data: await response.json() };
  }
  const rice = await prisma.product.create({ data: { name: 'Рис', unit: 'g' } });
  const carrot = await prisma.product.create({ data: { name: 'Морковь', unit: 'g' } });
  const employee = await prisma.employee.create({ data: { name: 'Анна' } });
  await prisma.dish.create({ data: { name: 'Плов', description: '',
    ingredients: { create: [{ productId: rice.id, quantityPerPortion: 100 }, { productId: carrot.id, quantityPerPortion: 50 }] }
  } });
  const body = { supplier: 'Овощи', arrivesAt: '2026-12-15T15:00:00Z', routeKey: 'north',
    items: [{ productId: rice.id, quantity: 500, expiryDate: '2026-12-18' }, { productId: carrot.id, quantity: 200, expiryDate: '2026-12-18' }] };
  assert.equal((await request('planned-deliveries', 'POST', { ...body, routeKey: 'constructor' })).status, 400);
  assert.equal((await request('planned-deliveries', 'POST', { ...body, items: [body.items[0], body.items[0]] })).status, 400);
  const created = await request('planned-deliveries', 'POST', body);
  assert.equal(created.status, 201);
  const path = 'planned-deliveries/' + created.data.id;
  assert.equal(await prisma.batch.count(), 0);
  assert.equal(await prisma.operation.count(), 0);
  assert.deepEqual((await request('kitchen-forecast')).data.dishes.map(({ current, projected }) => [current, projected]), [[0, 4]]);
  assert.equal((await request(path, 'PATCH', { delayed: true })).data.delayed, true);
  assert.equal((await request(path + '/accept', 'POST', { employeeId: employee.id + 1 })).status, 404);
  assert.equal(await prisma.batch.count(), 0);
  assert.equal((await request('planned-deliveries')).data[0].acceptedAt, null);
  const receipt = () => request(path + '/accept', 'POST', { employeeId: employee.id });
  const both = await Promise.all([receipt(), receipt()]);
  assert.deepEqual(both.map(result => result.status).sort(), [200, 409]);
  assert.equal(await prisma.batch.count(), 2);
  const operations = await prisma.operation.findMany({ include: { movements: true } });
  assert.equal(operations.length, 1);
  assert.equal(operations[0].employeeId, employee.id);
  assert.equal(operations[0].movements.length, 2);
  assert.deepEqual((await request('kitchen-forecast')).data.dishes.map(({ current, projected }) => [current, projected]), [[4, 4]]);
  const shifts = 'demo-shift-invitations';
  const shift = { cookKey: 'alina', workDate: '2026-12-17', startHour: 10, endHour: 15 };
  assert.equal((await request(shifts, 'POST', { ...shift, endHour: 19 })).status, 400);
  const invited = await request(shifts, 'POST', { ...shift, cost: 1 });
  assert.equal(invited.status, 201);
  assert.equal(invited.data.cost, 4250);
  assert.equal((await request(shifts, 'POST', { ...shift, startHour: 14, endHour: 17 })).status, 409);
  assert.equal((await request(shifts, 'POST', { ...shift, startHour: 15, endHour: 17 })).status, 201);
  assert.equal((await request(shifts)).data.length, 2);
  assert.equal(await prisma.employee.count(), 1);
});
