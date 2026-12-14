import { fetchResponse } from '../http.js';
import demoUrl from './overview.json?url&no-inline';

// Stock and overview share one demo snapshot until the API is connected.
export async function loadDemoSnapshot(signal) {
  if (import.meta.env.DEV) {
    // Consume the simulated failure once so Retry reads the real demo snapshot.
    const url = new URL(window.location.href);
    const preview = url.searchParams.get('previewError');
    if (['500', '503', '504', 'network'].includes(preview)) {
      url.searchParams.delete('previewError');
      window.history.replaceState(window.history.state, '', url);
      const details = preview === 'network' ? { network: true } : { status: Number(preview) };
      throw Object.assign(new Error('Демонстрация ошибки загрузки'), details);
    }
  }
  const response = await fetchResponse(demoUrl, { signal, cache: 'no-store' });
  if (!response.ok) throw Object.assign(new Error('Не удалось загрузить демоданные.'), { status: response.status });
  return response.json();
}
