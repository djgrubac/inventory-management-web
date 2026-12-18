import { OrderStatus } from '../../types/order';
import { orderStatusLabel } from '../../lib/orderLabels';
import { StatusBadge, type BadgeTone } from './StatusBadge';

// Cancelled is closed, not an error, so it is grey rather than red.
function tone(status: OrderStatus): BadgeTone {
  switch (status) {
    case OrderStatus.Pending:
      return 'info';
    case OrderStatus.Completed:
      return 'success';
    default:
      return 'muted';
  }
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge label={orderStatusLabel(status)} tone={tone(status)} />;
}
