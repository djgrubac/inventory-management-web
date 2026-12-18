import type { ReactNode } from 'react';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import DeleteIcon from '@mui/icons-material/Delete';
import { PriceLabel } from '../atoms/PriceLabel';
import { formatQuantity } from '../../lib/numbers';
import { isTransfer } from '../../lib/orderLabels';
import type { Order } from '../../types/order';

interface OrderLinesTableProps {
  order: Order;
  // Given only where lines can be removed (the full page, while the order is open).
  onRemove?: (productUid: string) => void;
  busy?: boolean;
  // What to say when the order has no lines yet.
  emptyMessage?: ReactNode;
  sx?: SxProps<Theme>;
}

// An order's lines. Transfers carry no prices on screen.
export function OrderLinesTable({ order, onRemove, busy = false, emptyMessage = 'No items on this order yet.', sx }: OrderLinesTableProps) {
  const transfer = isTransfer(order);
  const columnCount = (transfer ? 2 : 4) + (onRemove ? 1 : 0);

  return (
    <TableContainer component={Paper} variant="outlined" sx={sx}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Product</TableCell>
            <TableCell align="right">Quantity</TableCell>
            {!transfer && <TableCell align="right">Unit price</TableCell>}
            {!transfer && <TableCell align="right">Total</TableCell>}
            {onRemove && <TableCell align="right">Actions</TableCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {order.items.map((item) => (
            <TableRow key={item.productUid} hover>
              <TableCell>{item.productName}</TableCell>
              <TableCell align="right">{formatQuantity(item.quantity)}</TableCell>
              {!transfer && (
                <TableCell align="right">
                  <PriceLabel value={item.unitPrice} />
                </TableCell>
              )}
              {!transfer && (
                <TableCell align="right">
                  <PriceLabel value={item.unitPrice * item.quantity} />
                </TableCell>
              )}
              {onRemove && (
                <TableCell align="right">
                  <IconButton size="small" aria-label="Remove item" disabled={busy} onClick={() => onRemove(item.productUid)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              )}
            </TableRow>
          ))}
          {order.items.length === 0 && (
            <TableRow>
              <TableCell colSpan={columnCount} align="center">
                <Typography color="text.secondary">{emptyMessage}</Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
