export const OrderType = {
  Incoming: 1,
  Outgoing: 2,
  // Moves stock from the order's warehouse to its destination warehouse.
  Transfer: 3,
} as const;
export type OrderType = (typeof OrderType)[keyof typeof OrderType];

export const OrderStatus = {
  Pending: 2,
  Completed: 3,
  Cancelled: 4,
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export interface OrderItem {
  productUid: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  uid: string;
  status: OrderStatus;
  type: OrderType;
  warehouseUid: string;
  // From the order itself: the user may not be able to read both sides of a transfer.
  warehouseName: string;
  // Transfers only; null for incoming and outgoing orders.
  destinationWarehouseUid: string | null;
  destinationWarehouseName: string | null;
  items: OrderItem[];
  created: string;
}

export interface OrderQuery {
  warehouseUid?: string;
  type?: OrderType;
  status?: OrderStatus;
  pageNumber?: number;
  pageSize?: number;
}

export interface OrderPage {
  orders: Order[];
  totalCount: number;
}

export interface OrderApiItem {
  uid: string;
  status: OrderStatus;
  type: OrderType;
  warehouse: { uid: string; name: string };
  destinationWarehouse: { uid: string; name: string } | null;
  items: { product: { uid: string; name: string }; quantity: number; unitPrice: number }[];
  created: string;
}

export interface OrdersApiResponse {
  orders: OrderApiItem[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}
