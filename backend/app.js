import express from 'express';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  // Add API routes before the fallback.
  app.use('/api', (req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Маршрут не найден' } }));
  const dist = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
  if (existsSync(dist)) app.use(express.static(dist));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const invalid = err.status === 400;
    res.status(invalid ? 400 : 500).json({ error: {
      code: invalid ? 'INVALID_INPUT' : 'INTERNAL_ERROR',
      message: invalid ? 'Некорректный JSON' : 'Ошибка сервера'
    }});
  });
  return app;
}
