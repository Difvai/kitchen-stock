import { readList, sendJson } from './http.js';
import { calendarDayFormatter } from './format.js';
import { newestFirst } from './operations.js';

const timeZone = 'Europe/Moscow';
const calendarDay = calendarDayFormatter(timeZone);

// History and the overview resolve dish names from the same directory.
export function withSavedDish(snapshot, saved) {
  const dishes = snapshot.dishes;
  const next = dishes.some(dish => dish.id === saved.id)
    ? dishes.map(dish => dish.id === saved.id ? saved : dish)
    : [...dishes, saved];
  return { ...snapshot, dishes: next };
}

export const warehouseApi = {
  async read(signal) {
    const [products, batches, stock, entries] = await Promise.all([
      readList('products', signal),
      readList('batches', signal),
      readList('stock', signal),
      readList('operations', signal)
    ]);
    // Keep the journal readable by dish ID if only the recipe directory is down.
    let dishes = [];
    let dishNamesUnavailable = false;
    if (entries.some(entry => entry.type === 'cook') ||
        batches.some(batch => batch.quantityRemaining > 0 && batch.status === 'expiring')) {
      try {
        dishes = await readList('dishes', signal);
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        dishNamesUnavailable = true;
      }
    }
    return {
      snapshotDate: calendarDay(new Date()), timeZone,
      products, batches, stock, dishes, dishNamesUnavailable, operations: newestFirst(entries)
    };
  },
  createProduct: values => sendJson('products', 'POST', values),
  createDelivery: values => sendJson('deliveries', 'POST', values),
  createWriteoff: values => sendJson('writeoffs', 'POST', values),
  cook: values => sendJson('cook', 'POST', values)
};
