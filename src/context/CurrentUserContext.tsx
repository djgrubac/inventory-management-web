import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { apiError } from '../lib/api';
import { Role, WarehousePermission, type CurrentUser } from '../types/user';
import type { Order } from '../types/order';

interface CurrentUserContextValue {
  user: CurrentUser | null;
  loading: boolean;
  error: string | null;
  // The last load failed before the API answered: offline, or the server is down.
  unreachable: boolean;
  // Loads /api/users/me again, e.g. after an Administrator gave this user a role.
  refresh: () => Promise<void>;
  isAdministrator: boolean;
  canManageUsers: boolean;
  // Add and edit products and categories (Administrators and Managers).
  canEditCatalog: boolean;
  // Delete products (Administrators only).
  canDeleteProducts: boolean;
  // Adjust stock and create or change orders in this warehouse.
  canWrite: (warehouseUid: string) => boolean;
  // Change this order: Write on its warehouse and, for a transfer, on the destination too.
  canWriteOrder: (order: Pick<Order, 'warehouseUid' | 'destinationWarehouseUid'>) => boolean;
  // Edit the warehouse's details: Write on it, and Manager or Administrator.
  canEditWarehouse: (warehouseUid: string) => boolean;
}

const CurrentUserContext = createContext<CurrentUserContextValue | null>(null);

// Who is logged in, according to our API: role and warehouse permissions live
// in the API's database, not in the Auth0 token.
export function CurrentUserProvider({ children }: { children: ReactNode }) {
  const apiFetch = useApiFetch();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreachable, setUnreachable] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUnreachable(false);
    try {
      const response = await apiFetch('/api/users/me');
      if (!response.ok) throw await apiError(response, 'load your account');
      setUser(await response.json());
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to load your account.');
      // fetch() rejects with a TypeError only when no response came back at all.
      setUnreachable(err instanceof TypeError);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<CurrentUserContextValue>(() => {
    const isAdministrator = user?.role === Role.Administrator;
    const isManager = user?.role === Role.Manager;
    const writable = new Set(
      user?.warehouses.filter((w) => w.permission === WarehousePermission.Write).map((w) => w.warehouseUid),
    );
    const canWrite = (warehouseUid: string) => isAdministrator || writable.has(warehouseUid);
    return {
      user,
      loading,
      error,
      unreachable,
      refresh,
      isAdministrator,
      canManageUsers: (user?.assignableRoles.length ?? 0) > 0,
      canEditCatalog: isAdministrator || isManager,
      canDeleteProducts: isAdministrator,
      canWrite,
      canWriteOrder: (order) =>
        canWrite(order.warehouseUid) && (order.destinationWarehouseUid === null || canWrite(order.destinationWarehouseUid)),
      canEditWarehouse: (warehouseUid) => isAdministrator || (isManager && writable.has(warehouseUid)),
    };
  }, [user, loading, error, unreachable, refresh]);

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

export function useCurrentUser() {
  const ctx = useContext(CurrentUserContext);
  if (!ctx) throw new Error('useCurrentUser must be used within CurrentUserProvider');
  return ctx;
}
