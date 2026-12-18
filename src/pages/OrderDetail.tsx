import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { OrderStatusBadge } from '../components/atoms/OrderStatusBadge';
import { OrderFacts } from '../components/molecules/OrderFacts';
import { OrderLinesTable } from '../components/organisms/OrderLinesTable';
import { OrderStatusDialog, type PendingStatusChange } from '../components/organisms/OrderStatusDialog';
import { ProductPicker } from '../components/organisms/ProductPicker';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useOrder } from '../hooks/useOrder';
import { formatDateTime } from '../lib/dates';
import { OrderStatus } from '../types/order';
import type { Product } from '../types/product';
import { isOrderEditable, orderTypeLabel } from '../lib/orderLabels';
import { listSearchOf } from '../lib/orderPanel';

// The full page for one order, at /orders/<id>/full: everything the order panel shows,
// plus adding and removing lines.
export function OrderDetail() {
  const { uid = '' } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { addOrderItem, removeOrderItem, changeOrderStatus } = useInventoryData();
  const { canWriteOrder } = useCurrentUser();
  const { order, loadError, actionError, clearActionError, busy, run } = useOrder(uid);
  const [confirming, setConfirming] = useState<PendingStatusChange | null>(null);

  const [newProduct, setNewProduct] = useState<Product | null>(null);
  const [newQuantity, setNewQuantity] = useState('1');

  useDocumentTitle(order ? `${orderTypeLabel(order.type)} order · ${formatDateTime(order.created)}` : '');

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

  // Read-only users see the order but none of the controls that change it.
  const editable = isOrderEditable(order.status) && canWriteOrder(order);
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
      {/* Back to the list as it was left (its filters come along in router state); opened from
          anywhere else, the whole list. */}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate({ pathname: '/orders', search: listSearchOf(location.state) })}
        sx={{ mb: 2 }}
      >
        Back to orders
      </Button>

      {/* The status sits beside the title it describes. */}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" component="h1">
          {orderTypeLabel(order.type)} order
        </Typography>
        <OrderStatusBadge status={order.status} />
      </Stack>
      <OrderFacts order={order} sx={{ mb: 2 }} />

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={clearActionError}>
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

      <OrderLinesTable
        order={order}
        busy={busy}
        onRemove={editable ? (productUid) => run(() => removeOrderItem(order.uid, productUid)) : undefined}
        sx={{ mb: editable ? 2 : 0 }}
      />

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

      <OrderStatusDialog order={order} pending={confirming} onCancel={() => setConfirming(null)} onConfirm={handleConfirmStatus} />
    </Container>
  );
}
