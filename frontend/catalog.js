export function normalized(value) {
  return String(value ?? '').toLowerCase().replaceAll('ё', 'е').trim().replace(/\s+/g, ' ');
}

export function batchNumber(query) {
  const match = /^(?:партия\s*)?[№#]?\s*(\d+)$/.exec(normalized(query));
  return match ? Number(match[1]) : null;
}

export function stockRows(stock, batches, { status, query, sort, productId }) {
  const id = batchNumber(query);
  const search = normalized(query);
  const groups = new Map();
  for (const batch of batches) {
    if (!batch.quantityRemaining || (status && batch.status !== status)) continue;
    if (!groups.has(batch.productId)) groups.set(batch.productId, []);
    groups.get(batch.productId).push(batch);
  }
  const rows = [];
  for (const product of stock) {
    if (productId && productId !== product.productId) continue;
    let lots = groups.get(product.productId) ?? [];
    if (!normalized(product.name).includes(search)) {
      lots = lots.filter(b => b.id === id);
      if (!lots.length) continue;
    }
    if (status && !lots.length) continue;
    lots.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);
    rows.push({ product, lots });
  }
  if (sort === 'name') rows.sort((a, b) => a.product.name.localeCompare(b.product.name, 'ru'));
  if (sort === 'date') rows.sort((a, b) =>
    (a.lots[0]?.expiryDate ?? 'z').localeCompare(b.lots[0]?.expiryDate ?? 'z'));
  return rows;
}

export function catalogResults(data, employees, query) {
  const name = normalized(query);
  if (!name) return [];
  const number = batchNumber(query);
  const hits = [];
  for (const product of data.products) {
    const matches = normalized(product.name).includes(name);
    if (!matches && number === null) continue;
    const batches = data.batches.filter(b => b.productId === product.id &&
      (matches ? b.quantityRemaining > 0 : b.id === number));
    if (!matches && !batches.length) continue;
    batches.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate) || a.id - b.id);
    const stock = data.stock.find(row => row.productId === product.id);
    const dishes = data.dishes.filter(d => d.ingredients?.some(i => i.productId === product.id));
    hits.push({ product, stock, batches, dishes, batchId: matches ? null : number });
  }
  for (const dish of data.dishes) {
    if (normalized(dish.name).includes(name)) hits.push({ dish });
  }
  for (const employee of employees) {
    if (normalized(employee.name).includes(name)) hits.push({ employee });
  }
  const rank = hit => hit.batchId ? 2 : Number(normalized((hit.dish ?? hit.employee ?? hit.product).name) === name);
  return hits.sort((a, b) => rank(b) - rank(a));
}
