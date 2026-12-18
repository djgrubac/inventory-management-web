import { useCallback, type ReactNode } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import PaidIcon from '@mui/icons-material/Paid';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { ClickableRow, RowLink } from '../components/molecules/ClickableRow';
import { StatCard } from '../components/molecules/StatCard';
import { OpenOrdersCard } from '../components/molecules/OpenOrdersCard';
import { PriceLabel } from '../components/atoms/PriceLabel';
import { OrderStatusBadge } from '../components/atoms/OrderStatusBadge';
import { OrderTypeTag } from '../components/atoms/OrderTypeTag';
import { WarehouseValueChart } from '../components/organisms/WarehouseValueChart';
import { RecentMovementsList } from '../components/organisms/RecentMovementsList';
import { useInventoryData } from '../context/InventoryDataContext';
import { useLoad, type LoadState } from '../hooks/useLoad';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDateTime } from '../lib/dates';
import { formatQuantity } from '../lib/numbers';
import { LOW_STOCK_THRESHOLD } from '../types/product';
import { OrderStatus, OrderType, type Order } from '../types/order';
import { isTransfer, orderTotal, orderWarehouseLabel } from '../lib/orderLabels';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

// A dashboard widget: its title, an optional "View all" link, and its own loading and error state.
function Section<T>({ title, viewAllTo, state, children }: {
  title: string;
  viewAllTo?: string;
  state: LoadState<T>;
  children: (data: T) => ReactNode;
}) {
  return (
    <Stack spacing={1}>
      <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
        {viewAllTo && (
          <Link component={RouterLink} to={viewAllTo} variant="body2">
            View all
          </Link>
        )}
      </Stack>
      {state.loading && <LinearProgress />}
      {state.error && <Alert severity="error">{state.error}</Alert>}
      {state.data !== null && children(state.data)}
    </Stack>
  );
}

// Pending orders of one type, as the totalCount of a one-row page.
function useOpenOrderCount(type: OrderType, warehouseUid: string | undefined) {
  const { fetchOrders } = useInventoryData();
  return useLoad(
    useCallback(
      () => fetchOrders({ warehouseUid, type, status: OrderStatus.Pending, pageSize: 1 }).then((p) => p.totalCount),
      [fetchOrders, type, warehouseUid],
    ),
  );
}

// showWarehouse is off when the dashboard is filtered to one warehouse: every row would repeat it.
function RecentOrdersTable({ orders, showWarehouse }: { orders: Order[]; showWarehouse: boolean }) {
  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Created</TableCell>
            {showWarehouse && <TableCell>Warehouse</TableCell>}
            <TableCell>Type</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Total</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((order) => (
            // A click anywhere on the row opens the order; the date is the row's link for the keyboard.
            <ClickableRow key={order.uid} to={`/orders/${order.uid}`}>
              <TableCell sx={{ whiteSpace: 'nowrap' }}>
                <RowLink to={`/orders/${order.uid}`}>{formatDateTime(order.created)}</RowLink>
              </TableCell>
              {showWarehouse && <TableCell>{orderWarehouseLabel(order)}</TableCell>}
              <TableCell>
                <OrderTypeTag type={order.type} />
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={order.status} />
              </TableCell>
              <TableCell align="right">{isTransfer(order) ? '—' : <PriceLabel value={orderTotal(order)} />}</TableCell>
            </ClickableRow>
          ))}
          {orders.length === 0 && (
            <TableRow>
              <TableCell colSpan={showWarehouse ? 5 : 4} align="center">
                <Typography color="text.secondary">No orders yet.</Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export function Dashboard() {
  useDocumentTitle('Dashboard');
  const { warehouses, fetchOrders, fetchProducts, fetchStockSummary, fetchRecentMovements } = useInventoryData();

  // The warehouse filter lives in the URL; an unknown or unreadable one means all warehouses.
  const [searchParams, setSearchParams] = useSearchParams();
  const warehouseParam = searchParams.get('warehouse') ?? '';
  const warehouseUid = warehouses.some((w) => w.uid === warehouseParam) ? warehouseParam : undefined;
  const warehouseQuery = warehouseUid ? `&warehouse=${warehouseUid}` : '';

  const setWarehouse = (uid: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (uid) next.set('warehouse', uid);
        else next.delete('warehouse');
        return next;
      },
      { replace: true },
    );

  // Products have no warehouse filter, so the low-stock count always covers every readable warehouse.
  const lowStockCount = useLoad(
    useCallback(
      () => fetchProducts({ maxStockQuantity: LOW_STOCK_THRESHOLD, pageSize: 1 }).then((p) => p.totalCount),
      [fetchProducts],
    ),
  );
  const openIncoming = useOpenOrderCount(OrderType.Incoming, warehouseUid);
  const openOutgoing = useOpenOrderCount(OrderType.Outgoing, warehouseUid);
  const openTransfers = useOpenOrderCount(OrderType.Transfer, warehouseUid);

  // One request feeds both the Stock value card and the per-warehouse chart.
  const stockSummary = useLoad(useCallback(() => fetchStockSummary(warehouseUid), [fetchStockSummary, warehouseUid]));
  const recentOrders = useLoad(
    useCallback(() => fetchOrders({ warehouseUid, pageSize: 5 }).then((p) => p.orders), [fetchOrders, warehouseUid]),
  );
  const recentMovements = useLoad(
    useCallback(() => fetchRecentMovements({ warehouseUid, pageSize: 5 }), [fetchRecentMovements, warehouseUid]),
  );

  const totals = stockSummary.data?.reduce(
    (sum, row) => ({ value: sum.value + row.value, quantity: sum.quantity + row.quantity }),
    { value: 0, quantity: 0 },
  );
  const openOrdersPath = (type: OrderType) => `/orders?type=${type}&status=${OrderStatus.Pending}${warehouseQuery}`;

  const recentOrdersSection = (
    <Section title="Recent orders" viewAllTo={warehouseUid ? `/orders?warehouse=${warehouseUid}` : '/orders'} state={recentOrders}>
      {(orders) => <RecentOrdersTable orders={orders} showWarehouse={!warehouseUid} />}
    </Section>
  );
  const movementsSection = (
    <Section title="Latest movements" state={recentMovements}>
      {(rows) => <RecentMovementsList rows={rows} showWarehouse={!warehouseUid} />}
    </Section>
  );

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Dashboard
        </Typography>
        <TextField
          label="Warehouse"
          select
          value={warehouseUid ?? ''}
          onChange={(e) => setWarehouse(e.target.value)}
          size="small"
          sx={{ minWidth: 220 }}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
        >
          <MenuItem value="">All warehouses</MenuItem>
          {warehouses.map((w) => (
            <MenuItem key={w.uid} value={w.uid}>
              {w.name}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <StatCard
            label="Stock value"
            value={totals ? currency.format(totals.value) : '-'}
            caption={totals ? `${formatQuantity(totals.quantity)} units · at current price` : undefined}
            to={warehouseUid ? `/stock?warehouse=${warehouseUid}` : '/stock'}
            icon={<PaidIcon color="primary" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <StatCard
            label="Low stock"
            value={lowStockCount.data == null ? '-' : formatQuantity(lowStockCount.data)}
            caption={`≤ ${LOW_STOCK_THRESHOLD}, all warehouses`}
            to="/products?lowStock=1"
            icon={<WarningAmberIcon color="warning" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <OpenOrdersCard
            figures={[
              { label: 'Incoming', count: openIncoming.data, to: openOrdersPath(OrderType.Incoming) },
              { label: 'Outgoing', count: openOutgoing.data, to: openOrdersPath(OrderType.Outgoing) },
              { label: 'Transfers', count: openTransfers.data, to: openOrdersPath(OrderType.Transfer) },
            ]}
          />
        </Grid>
      </Grid>

      {/* One warehouse: a one-bar chart says nothing, so Recent orders moves up beside the feed. */}
      {warehouseUid ? (
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}>{recentOrdersSection}</Grid>
          <Grid size={{ xs: 12, md: 5 }}>{movementsSection}</Grid>
        </Grid>
      ) : (
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 7 }}>
            <Section title="Stock value by warehouse" state={stockSummary}>
              {(rows) =>
                // One readable warehouse makes a one-bar chart; the Stock value card already says it.
                rows.length === 1 ? (
                  <Typography color="text.secondary">All your stock is in {rows[0].warehouseName}.</Typography>
                ) : (
                  <WarehouseValueChart rows={rows} />
                )
              }
            </Section>
          </Grid>
          <Grid size={{ xs: 12, md: 5 }}>{movementsSection}</Grid>
          <Grid size={12}>{recentOrdersSection}</Grid>
        </Grid>
      )}
    </Container>
  );
}
