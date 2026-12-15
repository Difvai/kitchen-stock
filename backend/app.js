import express from 'express';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export function parseId(value) {
  const id = typeof value === 'string' && /^[0-9]+$/.test(value)
    ? Number(value)
    : NaN;

  if (!Number.isSafeInteger(id) || id < 1) {
    throw new ApiError(400, 'INVALID_INPUT', 'ID должен быть положительным целым числом');
  }

  return id;
}

const hasJsonBody = Symbol('hasJsonBody');

export function requireJsonObject(req, res, next) {
  if (!req[hasJsonBody] || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(new ApiError(400, 'INVALID_INPUT', 'Ожидается объект JSON'));
  }

  return next();
}

export function createApp({ apiRoutes } = {}) {
  const app = express();
  app.use(express.json({
    verify(req, res, buffer) {
      req[hasJsonBody] = buffer.length > 0;
    }
  }));
  const api = express.Router();

  api.get('/health', (req, res) => res.json({ status: 'ok' }));
  if (apiRoutes) {
    api.use(apiRoutes);
  }
  api.use((req, res, next) => {
    next(new ApiError(404, 'NOT_FOUND', 'Маршрут не найден'));
  });

  app.use('/api', api);
  const dist = fileURLToPath(new URL('../frontend/dist/', import.meta.url));
  if (existsSync(dist)) app.use(express.static(dist));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof ApiError) {
      return res.status(err.status).json({
        error: { code: err.code, message: err.message }
      });
    }
    const invalid = err.status === 400;
    res.status(invalid ? 400 : 500).json({
      error: {
        code: invalid ? 'INVALID_INPUT' : 'INTERNAL_ERROR',
        message: invalid ? 'Некорректный JSON' : 'Ошибка сервера'
      }
    });
  });
  return app;
}
