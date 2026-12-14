import { readList, sendJson } from './http.js';
import { calendarDayFormatter } from './format.js';
import { newestFirst } from './operations.js';

const timeZone = 'Europe/Moscow';
const calendarDay = calendarDayFormatter(timeZone);

export const warehouseApi = {
  async read(signal) {
    const [products, batches, stock, entries] = await Promise.all([
      readList('products', signal),
      readList('batches', signal),
      readList('stock', signal),
      readList('operations', signal)
    ]);
    // Dish names are a lookup from #8. An unavailable lookup leaves the operation visible by dish ID.
    const dishes = entries.some(entry => entry.type === 'cook')
      ? await readList('dishes', signal).catch(() => [])
      : [];
    return {
      snapshotDate: calendarDay(new Date()), timeZone,
      products, batches, stock, dishes, operations: newestFirst(entries)
    };
  },
  createProduct: values => sendJson('products', 'POST', values),
  createDelivery: values => sendJson('deliveries', 'POST', values),
  createWriteoff: values => sendJson('writeoffs', 'POST', values),
  cook: values => sendJson('cook', 'POST', values)
};
