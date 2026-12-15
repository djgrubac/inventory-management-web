import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useApiFetch } from '../hooks/useApiFetch';
import { apiError, toQueryString } from '../lib/api';
import type { Category } from '../types/category';
import type { Warehouse, WarehouseFormValues } from '../types/warehouse';
import type { ProductFormValues, ProductPage, ProductQuery, ProductsApiResponse } from '../types/product';
import type { StockPage, StockQuery, StocksApiResponse, StockSummaryApiItem, WarehouseStockSummary } from '../types/stock';
import type {
  RecentMovement,
  RecentMovementQuery,
  StockAdjustValues,
  StockMovementPage,
  StockMovementQuery,
  StockMovementsApiResponse,
} from '../types/stockMovement';
import { type OrderStatus, type Order, type OrderApiItem, type OrderPage, type OrderQuery, type OrdersApiResponse, type OrderType } from '../types/order';

// All HTTP calls to the API live in this file. Categories and warehouses are
// small, so they're loaded once on mount and kept in state (most screens need
// them for lookups and pickers). Products, stocks and orders are paged on the
// server (there can be thousands), so pages fetch them on demand through
// fetchProducts/fetchStocks/fetchOrders/fetchOrder instead.

function toOrder(item: OrderApiItem): Order {
  return {
    uid: item.uid,
    status: item.status,
    type: item.type,
    warehouseUid: item.warehouse.uid,
    warehouseName: item.warehouse.name,
    destinationWarehouseUid: item.destinationWarehouse?.uid ?? null,
    destinationWarehouseName: item.destinationWarehouse?.name ?? null,
    created: item.created,
    items: item.items.map((i) => ({
      productUid: i.product.uid,
      productName: i.product.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
    })),
  };
}

interface InventoryDataContextValue {
  categories: Category[];
  warehouses: Warehouse[];

  addCategory: (caption: string) => Promise<void>;

  // One page of products, filtered on the server.
  fetchProducts: (query: ProductQuery) => Promise<ProductPage>;
  addProduct: (values: ProductFormValues) => Promise<void>;
  updateProduct: (uid: string, values: ProductFormValues) => Promise<void>;
  deleteProduct: (uid: string) => Promise<void>;

  addWarehouse: (values: WarehouseFormValues) => Promise<void>;
  updateWarehouse: (uid: string, values: WarehouseFormValues) => Promise<void>;

  fetchStocks: (query: StockQuery) => Promise<StockPage>;
  adjustStock: (warehouseUid: string, productUid: string, values: StockAdjustValues) => Promise<void>;
  // The item card: one product's movements with a running balance.
  fetchStockMovements: (query: StockMovementQuery) => Promise<StockMovementPage>;
  // The dashboard: quantity and value per readable warehouse, or only the given one.
  fetchStockSummary: (warehouseUid?: string) => Promise<WarehouseStockSummary[]>;
  // The dashboard: every product's latest movements, newest first.
  fetchRecentMovements: (query: RecentMovementQuery) => Promise<RecentMovement[]>;

  fetchOrders: (query: OrderQuery) => Promise<OrderPage>;
  fetchOrder: (uid: string) => Promise<Order | null>;
  // destinationWarehouseUid: transfers only.
  createOrder: (type: OrderType, warehouseUid: string, destinationWarehouseUid?: string) => Promise<string>;
  addOrderItem: (orderUid: string, productUid: string, quantity: number) => Promise<void>;
  removeOrderItem: (orderUid: string, productUid: string) => Promise<void>;
  changeOrderStatus: (orderUid: string, newStatus: OrderStatus) => Promise<void>;
}

const InventoryDataContext = createContext<InventoryDataContextValue | null>(null);

export function InventoryDataProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const apiFetch = useApiFetch();

  const addProduct = async (values: ProductFormValues) => {
  const response = await apiFetch(`/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });

  if (!response.ok) {
    throw await apiError(response, 'add product');
  }
};

const updateProduct = async (uid: string, values: ProductFormValues) => {
  const response = await apiFetch(`/api/products/${uid}`,{
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, ...values }),
  });

  if (!response.ok) {
  throw await apiError(response, 'update product');
}
}

const deleteProduct = async (uid: string) => {
  const response = await apiFetch(`/api/products/${uid}`, {
    method: 'DELETE',
  });

  // e.g. "This product has stock history and can't be deleted."
  if (!response.ok) {
    throw await apiError(response, 'delete product');
  }
};

useEffect(()=> {
    const loadCategories = async ()=>{
    const response = await apiFetch(`/api/categories`);

    if (!response.ok){
      throw new Error(`Failed to load categories: ${response.status}`);
    }

    const data = await response.json();
    setCategories(data);
    };

    loadCategories().catch((err) => {
      console.error(err);
    });
  },[apiFetch])

  const addCategory = async (caption: string) => {
    const response = await apiFetch(`/api/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caption }),
    });

    if (!response.ok) {
      throw new Error(`Failed to add category: ${response.status}`);
    }

    const created: Category = await response.json();
    setCategories((prev) => [...prev, created]);
  };
  useEffect(()=> {
    const loadWarehouses = async ()=>{
    const response = await apiFetch(`/api/warehouses`);

    if (!response.ok){
      throw new Error(`Failed to load warehouses: ${response.status}`);
    }

    const data = await response.json();
    setWarehouses(data);
    };

    loadWarehouses().catch((err) => {
      console.error(err);
    });
  },[apiFetch])

  const addWarehouse = async (values: WarehouseFormValues) => {
  const response = await apiFetch(`/api/warehouses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });

  if (!response.ok) {
    throw new Error(`Failed to add warehouse: ${response.status}`);
  }

  const data = await response.json();
  setWarehouses((prev) => [...prev, { ...values, uid: data.uid }]);
};

  const updateWarehouse = async (uid: string, values: WarehouseFormValues) => {
  const response = await apiFetch(`/api/warehouses/${uid}`,{
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid, ...values }),
  });

  if (!response.ok) {
  throw new Error(`Failed to update warehouse: ${response.status}`);
}

  setWarehouses((prev) => prev.map((w) => (w.uid === uid ? { ...w, ...values } : w)));
};

  const fetchProducts = useCallback(async (query: ProductQuery): Promise<ProductPage> => {
    const response = await apiFetch(`/api/products?${toQueryString(query)}`);

    if (!response.ok) {
      throw await apiError(response, 'load products');
    }

    const data: ProductsApiResponse = await response.json();
    return { products: data.products, totalCount: data.totalCount };
  }, [apiFetch]);

  const fetchStocks = useCallback(async (query: StockQuery): Promise<StockPage> => {
    const response = await apiFetch(`/api/stocks?${toQueryString(query)}`);

    if (!response.ok) {
      throw await apiError(response, 'load stocks');
    }

    const data: StocksApiResponse = await response.json();
    return {
      stocks: data.stocks.map((item) => ({
        warehouseUid: item.warehouse.uid,
        warehouseName: item.warehouse.name,
        productUid: item.product.uid,
        productName: item.product.name,
        quantity: item.quantity,
      })),
      totalCount: data.totalCount,
    };
  }, [apiFetch]);

  // e.g. 400 "Quantity unchanged." or 409 "Stock changed at the same time. Please try again."
  const adjustStock = async (warehouseUid: string, productUid: string, values: StockAdjustValues) => {
    const response = await apiFetch(`/api/stocks/adjust`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warehouseUid,
        productUid,
        countedQuantity: values.countedQuantity,
        reason: values.reason,
        note: values.note.trim() || null,
      }),
    });

    if (!response.ok) {
      throw await apiError(response, 'adjust stock');
    }
  };

  const fetchStockMovements = useCallback(async (query: StockMovementQuery): Promise<StockMovementPage> => {
    const response = await apiFetch(`/api/stocks/movements?${toQueryString(query)}`);

    if (!response.ok) {
      throw await apiError(response, 'load stock movements');
    }

    const data: StockMovementsApiResponse = await response.json();
    return {
      productName: data.productName,
      openingBalance: data.openingBalance,
      closingBalance: data.closingBalance,
      movements: data.movements,
      totalCount: data.totalCount,
    };
  }, [apiFetch]);

  const fetchStockSummary = useCallback(async (warehouseUid?: string): Promise<WarehouseStockSummary[]> => {
    const response = await apiFetch(`/api/stocks/summary?${toQueryString({ warehouseUid })}`);

    if (!response.ok) {
      throw await apiError(response, 'load stock summary');
    }

    const data: StockSummaryApiItem[] = await response.json();
    return data.map((item) => ({
      warehouseUid: item.warehouse.uid,
      warehouseName: item.warehouse.name,
      quantity: item.quantity,
      value: item.value,
    }));
  }, [apiFetch]);

  const fetchRecentMovements = useCallback(async (query: RecentMovementQuery): Promise<RecentMovement[]> => {
    const response = await apiFetch(`/api/stocks/movements?${toQueryString({ ...query, sort: 'newest' })}`);

    if (!response.ok) {
      throw await apiError(response, 'load recent movements');
    }

    const data: { movements: RecentMovement[] } = await response.json();
    return data.movements;
  }, [apiFetch]);

  // The fetch* functions only read from the API, so they keep a stable
  // identity and pages can safely list them as effect dependencies.
  const fetchOrders = useCallback(async (query: OrderQuery): Promise<OrderPage> => {
    const response = await apiFetch(`/api/orders?${toQueryString(query)}`);

    if (!response.ok) {
      throw await apiError(response, 'load orders');
    }

    const data: OrdersApiResponse = await response.json();
    return { orders: data.orders.map(toOrder), totalCount: data.totalCount };
  }, [apiFetch]);

  const fetchOrder = useCallback(async (uid: string): Promise<Order | null> => {
    const response = await apiFetch(`/api/orders/${uid}`);

    if (response.status === 404) return null;
    if (!response.ok) {
      throw await apiError(response, 'load order');
    }

    return toOrder(await response.json());
  }, [apiFetch]);

  // The API requires a destination for transfers and refuses one on other orders.
  const createOrder = async (type: OrderType, warehouseUid: string, destinationWarehouseUid?: string) => {
    const response = await apiFetch(`/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, warehouseUid, destinationWarehouseUid: destinationWarehouseUid ?? null }),
    });

    if (!response.ok) {
      throw await apiError(response, 'create order');
    }

    const uid: string = await response.json();
    return uid;
  };

  const addOrderItem = async (orderUid: string, productUid: string, quantity: number) => {
    const response = await apiFetch(`/api/orders/${orderUid}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderUid, productUid, quantity }),
    });

    if (!response.ok) {
      throw await apiError(response, 'add item');
    }
  };

  const removeOrderItem = async (orderUid: string, productUid: string) => {
    const response = await apiFetch(`/api/orders/${orderUid}/items/${productUid}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw await apiError(response, 'remove item');
    }
  };

  // Completing an order moves stock on the server; pages that show stock or
  // product totals fetch fresh data whenever they're opened.
  const changeOrderStatus = async (orderUid: string, newStatus: OrderStatus) => {
    const response = await apiFetch(`/api/orders/${orderUid}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderUid, newStatus }),
    });

    if (!response.ok) {
      throw await apiError(response, 'change order status');
    }
  };

  const value = useMemo<InventoryDataContextValue>(
    () => ({
      categories,
      warehouses,
      addCategory,
      fetchProducts,
      addProduct,
      updateProduct,
      deleteProduct,
      addWarehouse,
      updateWarehouse,
      fetchStocks,
      adjustStock,
      fetchStockMovements,
      fetchStockSummary,
      fetchRecentMovements,
      fetchOrders,
      fetchOrder,
      createOrder,
      addOrderItem,
      removeOrderItem,
      changeOrderStatus,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [categories, warehouses],
  );

  return <InventoryDataContext.Provider value={value}>{children}</InventoryDataContext.Provider>;
}

export function useInventoryData() {
  const ctx = useContext(InventoryDataContext);
  if (!ctx) throw new Error('useInventoryData must be used within InventoryDataProvider');
  return ctx;
}
