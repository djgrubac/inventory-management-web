import type { SxProps, Theme } from '@mui/material/styles';
import { PriceLabel } from '../atoms/PriceLabel';
import { FactList, type Fact } from './FactList';
import { formatDateTime } from '../../lib/dates';
import { formatQuantity } from '../../lib/numbers';
import { isTransfer, orderTotal } from '../../lib/orderLabels';
import type { Order } from '../../types/order';

interface OrderFactsProps {
  order: Order;
  sx?: SxProps<Theme>;
}

// What someone opens an order for: where, when, how much. Names come from the order:
// the user may be able to read only one side of a transfer. Transfers carry no prices.
export function OrderFacts({ order, sx }: OrderFactsProps) {
  const transfer = isTransfer(order);
  const facts: Fact[] = [
    ...(transfer
      ? [
          { label: 'From', value: order.warehouseName },
          { label: 'To', value: order.destinationWarehouseName ?? '—' },
        ]
      : [{ label: 'Warehouse', value: order.warehouseName }]),
    { label: 'Created', value: formatDateTime(order.created) },
    { label: 'Items', value: formatQuantity(order.items.length) },
    ...(transfer ? [] : [{ label: 'Total', value: <PriceLabel value={orderTotal(order)} />, emphasis: true }]),
  ];
  return <FactList facts={facts} sx={sx} />;
}
