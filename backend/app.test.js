import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp, parseId, requireJsonObject } from './app.js';
import express from 'express';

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