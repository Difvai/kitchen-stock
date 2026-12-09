import demoUrl from './overview.json?url&no-inline';

// This local snapshot is the overview's explicit data source until issue #14.
export async function loadDemoOverview(signal) {
  const response = await fetch(demoUrl, { signal });
  if (!response.ok) throw new Error('Не удалось загрузить демоданные.');
  return response.json();
}
