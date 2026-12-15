import { useCallback, useEffect, useRef, useState } from 'react';
import { createDemoWarehouse } from './mocks/demoWarehouse.js';
import { loadDemoSnapshot } from './mocks/loadOverview.js';
import { newestFirst } from './operations.js';
import { warehouseApi, withSavedDish } from './warehouseApi.js';

export const demoMode = import.meta.env.VITE_WAREHOUSE_SOURCE === 'demo';

export default function useWarehouse(findEmployee, reloadEmployees, active = true) {
  const demoWarehouse = useRef(null);
  const readController = useRef(null);
  const [{ data, loading, loadError }, setSnapshot] = useState({ data: null, loading: true, loadError: null });

  const reload = useCallback(async ({ feedback } = {}) => {
    readController.current?.abort();
    const controller = new AbortController();
    readController.current = controller;
    setSnapshot(previous => ({ ...previous, loading: true }));
    try {
      let snapshot;
      if (demoMode) {
        if (!demoWarehouse.current) {
          const fixture = await loadDemoSnapshot(controller.signal);
          if (controller.signal.aborted) return;
          demoWarehouse.current = createDemoWarehouse(
            { ...fixture, operations: newestFirst(fixture.operations) }, findEmployee
          );
        }
        snapshot = demoWarehouse.current.read();
      } else {
        snapshot = await warehouseApi.read(controller.signal);
      }
      await feedback;
      if (!controller.signal.aborted) setSnapshot({ data: snapshot, loading: false, loadError: null });
    } catch (error) {
      await feedback;
      if (!controller.signal.aborted) setSnapshot(previous => ({ ...previous, loading: false, loadError: error }));
    }
  }, [findEmployee]);

  useEffect(() => {
    // The recipe editor reads its own catalog. Refresh the warehouse on return,
    // including operations and stock that may have changed during cooking.
    if (!active) return;
    reload();
    return () => {
      readController.current?.abort();
      readController.current = null;
    };
  }, [active, reload]);

  function onDishSaved(saved) {
    if (demoMode) return;
    setSnapshot(previous => previous.data
      ? { ...previous, data: withSavedDish(previous.data, saved) }
      : previous);
    // A save can finish after the user has returned to the warehouse.
    if (readController.current) reload();
  }

  async function save(action, payload) {
    const warehouse = demoMode ? demoWarehouse.current : warehouseApi;
    let result;
    try {
      result = await warehouse[action](payload);
    } catch (error) {
      if (!demoMode && readController.current) {
        const employeeRejected = action !== 'createProduct'
          && (error.status === 404 || error.error?.code === 'EMPLOYEE_INACTIVE');
        if (employeeRejected) await reloadEmployees();
        if (error.status === 409) await reload();
      }
      throw error;
    }

    if (readController.current) {
      if (demoMode) setSnapshot({ data: warehouse.read(), loading: false, loadError: null });
      else await reload();
    }
    return result;
  }

  return {
    data, demo: demoMode, retry: reload, save, onDishSaved,
    loadError: active && !data ? loadError : null,
    retrying: loading && Boolean(loadError),
    refreshFailed: active && Boolean(data && loadError),
    refreshing: Boolean(data) && loading,
    canSave: Boolean(data) && !loading && !loadError
  };
}
