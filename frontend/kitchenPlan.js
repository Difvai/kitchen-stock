// Use the very same pure functions as the server. No stock is reserved by a preview.
import { planFefo } from '../backend/domain/fefo.js';
import { withDishAvailability } from '../backend/domain/availability.js';

const byDate = (a, b) => a.expiryDate.localeCompare(b.expiryDate)
  || a.receivedDate.localeCompare(b.receivedDate) || a.id - b.id;

export function preview(dish, count, batches, today) {
  if (!dish?.ingredients?.length || !Number.isSafeInteger(count) || count < 1) return null;
  const changes = planFefo(dish.ingredients, batches, count, today);
  if (!changes) return null;
  const byId = new Map(batches.map(batch => [batch.id, batch]));
  return changes.map(({ batchId, quantityChange }) => {
    const batch = byId.get(batchId);
    return { ...batch, used: -quantityChange, left: batch.quantityRemaining + quantityChange };
  });
}

// Target each expiring batch only if the recipe can reach it in FEFO order.
export function suggestions(dishes, batches, today) {
  const recipes = withDishAvailability(dishes.filter(d => d.ingredients?.length), batches, today);
  const soon = batches.filter(b => b.status === 'expiring' && b.expiryDate >= today && b.quantityRemaining > 0);
  const before = new Map();
  const options = [];
  for (const batch of soon.sort(byDate)) {
    const amount = before.get(batch.productId) ?? 0;
    before.set(batch.productId, amount + batch.quantityRemaining);
    const matches = [];
    for (const dish of recipes) {
      const rate = dish.ingredients.find(i => i.productId === batch.productId)?.quantityPerPortion;
      if (!rate || dish.availability.portions * rate <= amount) continue;
      const minimum = Math.floor(amount / rate) + 1;
      const target = Math.ceil((amount + batch.quantityRemaining) / rate);
      const maximum = dish.availability.portions;
      const count = Math.min(maximum, target);
      matches.push({ dish, count, minimum, maximum, rate, finishes: count === target });
    }
    matches.sort((a, b) => Number(b.finishes) - Number(a.finishes) || a.count - b.count || b.rate - a.rate);
    if (matches.length) options.push({ batch, matches });
  }
  return options.sort((a, b) => a.batch.expiryDate.localeCompare(b.batch.expiryDate)
    || Number(b.matches[0].finishes) - Number(a.matches[0].finishes)
    || a.matches[0].count - b.matches[0].count);
}

// A second recipe uses only what would remain. Prefer finishing more urgent lots,
// breaking ties with fewer portions. No mixed-unit totals or exhaustive search.
export function pairWith(dishes, batches, today, firstId, usage) {
  const left = new Map(usage.map(row => [row.id, row.left]));
  const remaining = batches.map(b => left.has(b.id) ? { ...b, quantityRemaining: left.get(b.id) } : b);
  const options = suggestions(dishes.filter(d => d.id !== firstId), remaining, today);
  let best = null;
  for (const { matches } of options) {
    for (const { dish, count, finishes } of matches) {
      if (!finishes) continue;
      const rows = preview(dish, count, remaining, today);
      const finished = rows.filter(r => r.status === 'expiring' && !r.left);
      if (!best || finished.length > best.finished.length ||
          (finished.length === best.finished.length && count < best.count)) {
        best = { dish, count, finished, rows };
      }
    }
  }
  return best;
}
