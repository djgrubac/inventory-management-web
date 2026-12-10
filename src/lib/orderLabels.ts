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

export function orderTypeColor(type: OrderType): 'primary' | 'secondary' | 'info' {
  switch (type) {
    case OrderType.Outgoing:
      return 'secondary';
    case OrderType.Transfer:
      return 'info';
    default:
      return 'primary';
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
    case OrderStatus.Pending:
      return 'Pending';
    case OrderStatus.Completed:
      return 'Completed';
    case OrderStatus.Cancelled:
      return 'Cancelled';
    default:
      return 'Unknown';
  }
}

export function orderStatusColor(status: OrderStatus): 'warning' | 'success' | 'error' | 'default' {
  switch (status) {
    case OrderStatus.Pending:
      return 'warning';
    case OrderStatus.Completed:
      return 'success';
    case OrderStatus.Cancelled:
      return 'error';
    default:
      return 'default';
  }
}

export function isOrderEditable(status: OrderStatus): boolean {
  return status === OrderStatus.Pending;
}
