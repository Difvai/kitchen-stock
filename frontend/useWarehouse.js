import { useCallback, useEffect, useRef, useState } from 'react';
import { createDemoWarehouse } from './mocks/demoWarehouse.js';
import { loadDemoSnapshot } from './mocks/loadOverview.js';
import { newestFirst } from './operations.js';
import { warehouseApi } from './warehouseApi.js';

export const demoMode = import.meta.env.VITE_WAREHOUSE_SOURCE !== 'api';

export default function useWarehouse(findEmployee, reloadEmployees) {
  const demoWarehouse = useRef(null);
  const readController = useRef(null);
  const [{ data, loading, failed }, setSnapshot] = useState({ data: null, loading: true, failed: false });

  const reload = useCallback(async () => {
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
      if (!controller.signal.aborted) setSnapshot({ data: snapshot, loading: false, failed: false });
    } catch {
      if (!controller.signal.aborted) setSnapshot(previous => ({ ...previous, loading: false, failed: true }));
    }
  }, [findEmployee]);

  useEffect(() => {
    reload();
    return () => {
      readController.current?.abort();
      readController.current = null;
    };
  }, [reload]);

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
      if (demoMode) setSnapshot({ data: warehouse.read(), loading: false, failed: false });
      else await reload();
    }
    return result;
  }

  return {
    data, demo: demoMode, retry: reload, save,
    failed: !data && failed && !loading,
    refreshFailed: Boolean(data) && failed,
    refreshing: Boolean(data) && loading,
    canSave: Boolean(data) && !loading && !failed
  };
}
