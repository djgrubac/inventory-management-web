import { OrderStatus, OrderType, type Order } from '../types/order';

export function orderTotal(order: Order): number {
  return order.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function orderTypeLabel(type: OrderType): string {
  switch (type) {
    case OrderType.Incoming:
      return 'Incoming';
    case OrderType.Outgoing:
      return 'Outgoing';
    case OrderType.Transfer:
      return 'Transfer';
    default:
      return 'Unknown';
  }
}

export function isTransfer(order: Pick<Order, 'type'>): boolean {
  return order.type === OrderType.Transfer;
}

// "North → South" for a transfer, otherwise the order's warehouse.
export function orderWarehouseLabel(order: Order): string {
  return isTransfer(order) && order.destinationWarehouseName
    ? `${order.warehouseName} → ${order.destinationWarehouseName}`
    : order.warehouseName;
}

export function orderStatusLabel(status: OrderStatus): string {
  switch (status) {
    // "Open", as the dashboard counts them; the API calls the state Pending.
    case OrderStatus.Pending:
      return 'Open';
    case OrderStatus.Completed:
      return 'Completed';
    case OrderStatus.Cancelled:
      return 'Cancelled';
    default:
      return 'Unknown';
  }
}

export function isOrderEditable(status: OrderStatus): boolean {
  return status === OrderStatus.Pending;
}
