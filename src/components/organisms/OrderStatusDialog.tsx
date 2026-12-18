import { ConfirmDialog } from '../molecules/ConfirmDialog';
import { formatQuantity } from '../../lib/numbers';
import { isTransfer } from '../../lib/orderLabels';
import { OrderStatus, OrderType, type Order } from '../../types/order';

export type PendingStatusChange = typeof OrderStatus.Completed | typeof OrderStatus.Cancelled;

function plural(count: number, one: string, many: string): string {
  return `${formatQuantity(count)} ${count === 1 ? one : many}`;
}

// What completing the order does to stock, in words: "This adds 182 units of 5 products
// to stock at North. You can't undo this."
function completeDescription(order: Order): string {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const what = `${plural(units, 'unit', 'units')} of ${plural(order.items.length, 'product', 'products')}`;
  const effect = isTransfer(order)
    ? `moves ${what} from ${order.warehouseName} to ${order.destinationWarehouseName ?? 'the destination'}`
    : order.type === OrderType.Incoming
      ? `adds ${what} to stock at ${order.warehouseName}`
      : `removes ${what} from stock at ${order.warehouseName}`;
  return `This ${effect}. You can't undo this.`;
}

interface OrderStatusDialogProps {
  order: Order;
  // The change waiting for confirmation; null keeps the dialog closed.
  pending: PendingStatusChange | null;
  onCancel: () => void;
  onConfirm: () => void;
}

// Asks before completing or cancelling an order. Neither dialog says "Cancel" on the
// button that only closes it.
export function OrderStatusDialog({ order, pending, onCancel, onConfirm }: OrderStatusDialogProps) {
  return (
    <ConfirmDialog
      open={pending !== null}
      {...(pending === OrderStatus.Completed
        ? {
            title: 'Complete this order?',
            description: completeDescription(order),
            confirmLabel: 'Complete order',
            cancelLabel: 'Not yet',
            confirmColor: 'primary' as const,
          }
        : {
            title: 'Cancel this order?',
            description: "It stays in the list as Cancelled and can't be edited or completed again.",
            confirmLabel: 'Cancel order',
            cancelLabel: 'Keep order',
            confirmColor: 'error' as const,
          })}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
