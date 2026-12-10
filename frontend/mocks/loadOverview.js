import demoUrl from './overview.json?url&no-inline';

// Stock and overview share one demo snapshot until the API is connected.
export async function loadDemoSnapshot(signal) {
  const response = await fetch(demoUrl, { signal });
  if (!response.ok) throw new Error('Не удалось загрузить демоданные.');
  return response.json();
}
