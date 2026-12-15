import { test } from 'node:test';
import { readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createApp, parseId, requireJsonObject } from './app.js';
import express from 'express';
import { createDishesRouter } from './routes/dishes.js';
import { demoDishes } from './prisma/demo-data.js';
import { dishIcons } from '../shared/dishIcons.js';
import { createProductsRouter } from './routes/products.js';
import { createEmployeesRouter } from './routes/employees.js';
import { employeePortraits } from '../shared/employeePortraits.js';

async function withApiServer(run, options) {
  const server = createApp(options).listen(0, '127.0.0.1');

  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });

    const base = 'http://127.0.0.1:' + server.address().port;
    await run(base);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

test('health and unknown API routes', async () => {
  await withApiServer(async base => {
    const health = await fetch(base + '/api/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const unknown = await fetch(base + '/api/unknown');
    assert.equal(unknown.status, 404);
    assert.equal((await unknown.json()).error.code, 'NOT_FOUND');
  });
});

test('malformed JSON returns a 400 API error', async () => {
  await withApiServer(async base => {
    const response = await fetch(base + '/api/unknown', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"name":'
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      error: {
        code: 'INVALID_INPUT',
        message: 'Некорректный JSON'
      }
    });
  });
});
test('parseId accepts positive integer IDs and rejects invalid values', () => {
  assert.equal(parseId('12'), 12);

  for (const value of ['0', '-1', '1.5', '1e2', 'abc', '9007199254740992']) {
    assert.throws(() => parseId(value), {
      status: 400,
      code: 'INVALID_INPUT'
    });
  }
});
test('API returns 400 for an invalid path ID', async () => {
  const routes = express.Router();

  routes.get('/test/:id', (req, res) => {
    const id = parseId(req.params.id);
    res.json({ id });
  });

  await withApiServer(async base => {
    const valid = await fetch(base + '/api/test/12');
    assert.equal(valid.status, 200);
    assert.deepEqual(await valid.json(), { id: 12 });

    const invalid = await fetch(base + '/api/test/0');
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), {
      error: {
        code: 'INVALID_INPUT',
        message: 'ID должен быть положительным целым числом'
      }
    });
  }, { apiRoutes: routes });
});

test('API requires a JSON object on routes with body validation', async () => {
  const routes = express.Router();

  routes.post('/test', requireJsonObject, (req, res) => {
    res.json(req.body);
  });

  await withApiServer(async base => {
    const send = body => fetch(base + '/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body
    });

    const valid = await send('{"name":"Рис"}');
    assert.equal(valid.status, 200);
    assert.deepEqual(await valid.json(), { name: 'Рис' });

    for (const body of ['[]', '']) {
      const invalid = await send(body);
      assert.equal(invalid.status, 400);
      assert.deepEqual(await invalid.json(), {
        error: {
          code: 'INVALID_INPUT',
          message: 'Ожидается объект JSON'
        }
      });
    }
  }, { apiRoutes: routes });
});
test('POST /api/products validates input before creating a product', async () => {
  const calls = [];
  const routes = createProductsRouter({
    async createProduct(data) {
      calls.push(data);
      return { id: 1, ...data };
    }
  });

  await withApiServer(async base => {
    const send = body => fetch(base + '/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const emptyName = await send({ name: '   ', unit: 'g' });
    assert.equal(emptyName.status, 400);
    assert.deepEqual(await emptyName.json(), {
      error: { code: 'INVALID_INPUT', message: 'Укажите название продукта' }
    });

    const invalidUnit = await send({ name: 'Рис', unit: 'kg' });
    assert.equal(invalidUnit.status, 400);
    assert.deepEqual(await invalidUnit.json(), {
      error: {
        code: 'INVALID_INPUT',
        message: 'Единица измерения должна быть g, ml или pcs'
      }
    });

    assert.equal(calls.length, 0);

    const created = await send({ name: ' Рис ', unit: 'g' });
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), { id: 1, name: 'Рис', unit: 'g' });
    assert.deepEqual(calls, [{ name: 'Рис', unit: 'g' }]);
  }, { apiRoutes: routes });
});
test('employees API creates, deactivates and lists an employee', async () => {
  let employee;

  const routes = createEmployeesRouter({
    listEmployees: async () => employee ? [employee] : [],
    createEmployee: async data => {
      employee = { id: 1, ...data, isActive: true };
      return employee;
    },
    updateEmployee: async (id, changes) => {
      if (employee?.id !== id) return null;
      employee = { ...employee, ...changes };
      return employee;
    }
  });

  await withApiServer(async base => {
    const send = (path, method, values) => fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values)
    });

    const invalid = await send('/api/employees', 'POST', { name: '   ' });
    assert.equal(invalid.status, 400);
    assert.equal(employee, undefined);

    const created = await send('/api/employees', 'POST', { name: ' Test cook ' });
    assert.equal(created.status, 201);
    assert.deepEqual(await created.json(), {
      id: 1, name: 'Test cook', avatarKey: null, isActive: true
    });

    const updated = await send('/api/employees/1', 'PATCH', { isActive: false });
    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).isActive, false);

    const list = await fetch(base + '/api/employees');
    assert.equal(list.status, 200);
    assert.deepEqual(await list.json(), [
      { id: 1, name: 'Test cook', avatarKey: null, isActive: false }
    ]);

    const missing = await send('/api/employees/999', 'PATCH', { isActive: false });
    assert.equal(missing.status, 404);
  }, { apiRoutes: routes });
});

test('employees API accepts bundled portraits, rejects arbitrary paths and restores initials', async () => {
  const files = readdirSync(new URL('../frontend/assets/avatars/', import.meta.url));
  const keys = files.filter(file => /^avatar-[a-z0-9-]+\.webp$/.test(file))
    .map(file => file.slice(0, -5)).sort();
  assert.ok(keys.length > 0);
  assert.deepEqual(keys, employeePortraits.map(person => person.avatarKey).sort());

  const routes = createEmployeesRouter({
    createEmployee: async data => ({ id: 1, ...data, isActive: true }),
    updateEmployee: async (id, changes) => ({ id, ...changes })
  });
  await withApiServer(async base => {
    const save = (avatarKey, create = false) => fetch(base + (create ? '/api/employees' : '/api/employees/1'), {
      method: create ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Повар', avatarKey })
    });
    const created = await save(keys[0], true);
    assert.equal(created.status, 201);
    assert.equal((await created.json()).avatarKey, keys[0]);
    for (const key of [...keys, null]) {
      const response = await save(key);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).avatarKey, key);
    }
    for (const key of ['avatar-999', '../avatar-01', 'https://example.org/face.webp', 1]) {
      assert.equal((await save(key)).status, 400);
    }
  }, { apiRoutes: routes });
});

test('dish icon catalog covers the demo recipes and has one default icon', () => {
  const keys = dishIcons.map(icon => icon.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(keys.at(-1), null);
  for (const [key] of demoDishes) assert.ok(keys.includes(key), key);
});

test('dish API validates icons, preserves an omitted field and supports reset', async () => {
  const routes = createDishesRouter({
    createDish: values => values,
    updateDish: (id, changes) => changes
  });

  await withApiServer(async base => {
    const send = async (method, body, status) => {
      const url = base + '/api/dishes' + (method === 'POST' ? '' : '/1');
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      assert.equal(response.status, status);
      return response.json();
    };
    const dish = { name: 'Салат', description: '', ingredients: [] };
    assert.equal((await send('POST', dish, 201)).illustrationKey, null);
    assert.equal((await send('POST', { ...dish, illustrationKey: 'salad' }, 201)).illustrationKey, 'salad');
    assert.deepEqual(await send('PATCH', { name: 'Обед' }, 200), { name: 'Обед' });
    for (const illustrationKey of ['burger', null]) {
      assert.deepEqual(await send('PATCH', { illustrationKey }, 200), { illustrationKey });
    }
    for (const illustrationKey of ['unknown', 1, ['salad']]) {
      await send('POST', { ...dish, illustrationKey }, 400);
      await send('PATCH', { illustrationKey }, 400);
    }
  }, { apiRoutes: routes });
});

test('GET /dishes включает доступность только по запросу каталога', async () => {
  const dish = { id: 7, name: 'Салат', ingredients: [] };
  const routes = createDishesRouter({
    listDishes: ({ includeAvailability }) => [includeAvailability ? { ...dish, availability: null } : dish]
  });
  await withApiServer(async base => {
    const url = base + '/api/dishes';
    assert.deepEqual(await (await fetch(url)).json(), [dish]);
    assert.deepEqual(await (await fetch(url + '?include=availability')).json(), [{ ...dish, availability: null }]);
  }, { apiRoutes: routes });
});
