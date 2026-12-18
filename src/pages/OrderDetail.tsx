import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { PriceLabel } from '../components/atoms/PriceLabel';
import { OrderStatusBadge } from '../components/atoms/OrderStatusBadge';
import { ConfirmDialog } from '../components/molecules/ConfirmDialog';
import { FactList, type Fact } from '../components/molecules/FactList';
import { ProductPicker } from '../components/organisms/ProductPicker';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDateTime } from '../lib/dates';
import { formatQuantity } from '../lib/numbers';
import { OrderStatus, OrderType, type Order } from '../types/order';
import type { Product } from '../types/product';
import { isOrderEditable, isTransfer, orderTotal, orderTypeLabel } from '../lib/orderLabels';

type PendingStatusChange = typeof OrderStatus.Completed | typeof OrderStatus.Cancelled;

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

export function OrderDetail() {
  const { uid = '' } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const { warehouses, fetchOrder, addOrderItem, removeOrderItem, changeOrderStatus } = useInventoryData();
  const { canWriteOrder } = useCurrentUser();

  // undefined = still loading, null = not found
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<PendingStatusChange | null>(null);

  const [newProduct, setNewProduct] = useState<Product | null>(null);
  const [newQuantity, setNewQuantity] = useState('1');

  useDocumentTitle(order ? `${orderTypeLabel(order.type)} order · ${formatDateTime(order.created)}` : '');

  const loadOrder = useCallback(async () => {
    setOrder(await fetchOrder(uid));
  }, [fetchOrder, uid]);

  useEffect(() => {
    setOrder(undefined);
    setLoadError(null);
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
    }
  };

  if (loadError) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="error">{loadError}</Alert>
      </Container>
    );
  }

  if (order === undefined) {
    return (
      <Container sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (!order) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography>Order not found.</Typography>
      </Container>
    );
  }

  const transfer = isTransfer(order);
  // What someone opens an order for: where, when, how much. Names come from the order:
  // the user may be able to read only one side of a transfer. Transfers carry no prices.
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
  // Read-only users see the order but none of the controls that change it.
  const editable = isOrderEditable(order.status) && canWriteOrder(order);
  // Back to a warehouse list the user can read: the source, else the destination.
  const backWarehouseUid = warehouses.some((w) => w.uid === order.warehouseUid)
    ? order.warehouseUid
    : (order.destinationWarehouseUid ?? order.warehouseUid);
  // Transfers carry no prices on screen.
  const columnCount = (transfer ? 2 : 4) + (editable ? 1 : 0);
  const quantity = Number(newQuantity);

  const handleAddItem = async () => {
    if (!newProduct) return;
    const added = await run(() => addOrderItem(order.uid, newProduct.uid, quantity));
    if (added) {
      setNewProduct(null);
      setNewQuantity('1');
    }
  };

  const handleConfirmStatus = async () => {
    if (!confirming) return;
    const status = confirming;
    setConfirming(null);
    await run(() => changeOrderStatus(order.uid, status));
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(`/orders?warehouse=${backWarehouseUid}`)} sx={{ mb: 2 }}>
        Back to orders
      </Button>

      {/* The status sits beside the title it describes. */}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h1">
          {orderTypeLabel(order.type)} order
        </Typography>
        <OrderStatusBadge status={order.status} />
      </Stack>
      <FactList facts={facts} sx={{ mb: 2 }} />

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {editable && (
        <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
          <Button variant="contained" disabled={order.items.length === 0 || busy} onClick={() => setConfirming(OrderStatus.Completed)}>
            Complete order
          </Button>
          <Button variant="outlined" color="error" disabled={busy} onClick={() => setConfirming(OrderStatus.Cancelled)}>
            Cancel order
          </Button>
        </Stack>
      )}

      <TableContainer component={Paper} variant="outlined" sx={{ mb: editable ? 2 : 0 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell align="right">Quantity</TableCell>
              {!transfer && <TableCell align="right">Unit price</TableCell>}
              {!transfer && <TableCell align="right">Total</TableCell>}
              {editable && <TableCell align="right">Actions</TableCell>}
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
                {editable && (
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      aria-label="Remove item"
                      disabled={busy}
                      onClick={() => run(() => removeOrderItem(order.uid, item.productUid))}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {order.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount} align="center">
                  <Typography color="text.secondary">No items on this order yet.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {editable && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <ProductPicker value={newProduct} onChange={setNewProduct} label="Product" sx={{ minWidth: 320 }} />
          <TextField
            label="Quantity"
            type="number"
            value={newQuantity}
            onChange={(e) => setNewQuantity(e.target.value)}
            size="small"
            sx={{ width: 120 }}
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
          />
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            disabled={!newProduct || !Number.isInteger(quantity) || quantity <= 0 || busy}
            onClick={handleAddItem}
          >
            Add item
          </Button>
        </Stack>
      )}

      {/* Neither dialog says "Cancel" on the button that only closes it. */}
      <ConfirmDialog
        open={confirming !== null}
        {...(confirming === OrderStatus.Completed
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
        onCancel={() => setConfirming(null)}
        onConfirm={handleConfirmStatus}
      />
    </Container>
  );
}
