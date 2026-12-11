async function apiRequest(path, options) {
  const response = await fetch('/api/' + path, options);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(body?.error?.message ?? 'Запрос не выполнен.');
    error.status = response.status;
    error.error = body?.error;
    throw error;
  }
  if (body === null) throw new Error('Сервер не вернул данные.');
  return body;
}

export async function readList(path, signal) {
  const rows = await apiRequest(path, { signal });
  if (!Array.isArray(rows)) throw new Error('Сервер не вернул список.');
  return rows;
}

export function sendJson(path, method, values) {
  return apiRequest(path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values)
  });
}
