import { normalized, batchNumber } from './catalog.js';
import { authorId, filterHistory } from './historyAuthors.js';
import { operationLabels } from './operations.js';

export function findOperations(data, filters, authors) {
  const name = normalized(filters.search);
  const number = batchNumber(name);
  const dishes = new Map(data.dishes.map(d => [d.id, d.name]));
  const products = new Map(data.products.map(p => [p.id, p.name]));
  return filterHistory(data.operations, filters).filter(op => {
    if (filters.id && op.id !== filters.id) return false;
    if (filters.product && !op.movements.some(m => m.productId === filters.product)) return false;
    if (filters.batch && !op.movements.some(m => m.batchId === filters.batch)) return false;
    if (!name) return true;
    if (number != null) return op.movements.some(m => m.batchId === number);
    return [dishes.get(op.dishId), op.reason, authors.get(authorId(op))?.name, operationLabels[op.type],
      ...op.movements.map(m => products.get(m.productId))].some(value => normalized(value).includes(name));
  });
}

export function employeeActivity(operations, id) {
  const own = operations.filter(op => authorId(op) === id);
  const result = { delivery: 0, writeoff: 0, cook: 0, portions: 0, last: own[0] };
  for (const op of own) {
    result[op.type] += 1;
    if (op.type === 'cook') result.portions += op.portions;
  }
  return result;
}

export function batchTimeline(data, batchId) {
  const events = [];
  for (const op of data.operations) {
    const changes = op.movements.filter(m => m.batchId === batchId);
    if (!changes.length) continue;
    const change = changes.reduce((sum, m) => sum + m.quantityChange, 0);
    const dish = op.type === 'cook' && data.dishes.find(d => d.id === op.dishId);
    events.push({ id: op.id, label: dish?.name || operationLabels[op.type], change, createdAt: op.createdAt });
  }
  return events.reverse();
}
