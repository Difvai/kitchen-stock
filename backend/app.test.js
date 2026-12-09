import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';

test('health and unknown API routes', async () => {
  const server = createApp().listen(0, '127.0.0.1');
  try {
    await new Promise((resolve, reject) => {
      server.once('listening', resolve);
      server.once('error', reject);
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    let response = await fetch(base + '/api/health');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
    response = await fetch(base + '/api/unknown');
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, 'NOT_FOUND');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
