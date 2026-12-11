import { calendarDayFormatter } from './format.js';
import { newestFirst } from './operations.js';

const timeZone = 'Europe/Moscow';
const calendarDay = calendarDayFormatter(timeZone);

async function request(path, options) {
  const response = await fetch('/api/' + path, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error?.message ?? 'Запрос к складу не выполнен.');
    error.status = response.status;
    error.error = body?.error;
    throw error;
  }
  if (body === null) throw new Error('Сервер не вернул данные.');
  return body;
}

async function list(path, signal) {
  const rows = await request(path, { signal });
  if (!Array.isArray(rows)) throw new Error('Сервер не вернул список.');
  return rows;
}

function post(path, values) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values)
  });
}

export const warehouseApi = {
  async read(signal) {
    const [products, batches, stock, entries] = await Promise.all([
      list('products', signal),
      list('batches', signal),
      list('stock', signal),
      list('operations', signal)
    ]);
    // Dish names are a lookup from #8. An unavailable lookup leaves the operation visible by dish ID.
    const dishes = entries.some(entry => entry.type === 'cook')
      ? await list('dishes', signal).catch(() => [])
      : [];
    return {
      snapshotDate: calendarDay(new Date()), timeZone,
      products, batches, stock, dishes, operations: newestFirst(entries)
    };
  },
  createProduct: values => post('products', values),
  createDelivery: values => post('deliveries', values),
  createWriteoff: values => post('writeoffs', values)
};
