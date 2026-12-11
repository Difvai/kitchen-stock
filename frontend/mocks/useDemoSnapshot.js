import { useEffect, useRef, useState } from 'react';
import { createDemoWarehouse } from './demoWarehouse.js';
import { loadDemoSnapshot } from './loadOverview.js';

export default function useDemoSnapshot() {
  const warehouse = useRef(null);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    loadDemoSnapshot(controller.signal)
      .then(snapshot => {
        if (controller.signal.aborted) return;
        warehouse.current = createDemoWarehouse(snapshot);
        setData(snapshot);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setFailed(false);
    setAttempt(value => value + 1);
  }

  async function save(action, payload) {
    const store = warehouse.current;
    const result = await store[action](payload);
    setData(store.read());
    return result;
  }

  return { data, failed, retry, save };
}
