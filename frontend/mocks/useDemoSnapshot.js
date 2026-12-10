import { useEffect, useState } from 'react';
import { loadDemoSnapshot } from './loadOverview.js';

export default function useDemoSnapshot() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadDemoSnapshot(controller.signal)
      .then(snapshot => { if (!controller.signal.aborted) setData(snapshot); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setFailed(false);
    setAttempt(value => value + 1);
  }

  return { data, failed, retry };
}
