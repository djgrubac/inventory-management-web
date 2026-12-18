import { useCallback, useEffect, useState } from 'react';
import { useInventoryData } from '../context/InventoryDataContext';
import type { Order } from '../types/order';

// Loads one order and runs changes to it, for the order page and the order panel alike.
// onChanged runs after every change attempt, so a list beside the order can refresh.
export function useOrder(uid: string, onChanged?: () => void) {
  const { fetchOrder } = useInventoryData();

  // undefined = still loading, null = not found
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setOrder(await fetchOrder(uid));
  }, [fetchOrder, uid]);

  useEffect(() => {
    setOrder(undefined);
    setLoadError(null);
    setActionError(null);
    loadOrder().catch((err) => {
      console.error(err);
      setLoadError(err instanceof Error ? err.message : 'Failed to load order.');
    });
  }, [loadOrder]);

  // Runs a mutation, then reloads the order so totals and merged quantities
  // come from the server. Errors (e.g. insufficient stock) are shown inline.
  // After a failure the order is reloaded too: a 409 means someone else changed
  // it, so the message appears next to its current state.
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await loadOrder();
      return true;
    } catch (err) {
      console.error(err);
      setActionError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      await loadOrder().catch((reloadErr) => console.error(reloadErr));
      return false;
    } finally {
      setBusy(false);
      onChanged?.();
    }
  };

  return { order, loadError, actionError, clearActionError: () => setActionError(null), busy, run };
}
