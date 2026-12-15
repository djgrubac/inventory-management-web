import { useCallback, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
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
import Chip from '@mui/material/Chip';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CallReceivedIcon from '@mui/icons-material/CallReceived';
import CallMadeIcon from '@mui/icons-material/CallMade';
import SyncAltIcon from '@mui/icons-material/SyncAlt';
import { StatCard } from '../components/molecules/StatCard';
import { PriceLabel } from '../components/atoms/PriceLabel';
import { WarehouseStockTable } from '../components/organisms/WarehouseStockTable';
import { RecentMovementsTable } from '../components/organisms/RecentMovementsTable';
import { useInventoryData } from '../context/InventoryDataContext';
import { useLoad, type LoadState } from '../hooks/useLoad';
import { LOW_STOCK_THRESHOLD } from '../types/product';
import { OrderStatus, OrderType } from '../types/order';
import { isTransfer, orderStatusColor, orderStatusLabel, orderTotal, orderTypeColor, orderTypeLabel, orderWarehouseLabel } from '../lib/orderLabels';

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
        <Typography variant="h6">{title}</Typography>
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

const countOf = (state: LoadState<number>) => state.data ?? '-';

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

export function Dashboard() {
  const navigate = useNavigate();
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

  // Counts are the totalCount of a one-row page. Products have no warehouse filter, so
  // those two cards always cover every readable warehouse.
  const productCount = useLoad(useCallback(() => fetchProducts({ pageSize: 1 }).then((p) => p.totalCount), [fetchProducts]));
  const lowStockCount = useLoad(
    useCallback(
      () => fetchProducts({ maxStockQuantity: LOW_STOCK_THRESHOLD, pageSize: 1 }).then((p) => p.totalCount),
      [fetchProducts],
    ),
  );
  const openIncoming = useOpenOrderCount(OrderType.Incoming, warehouseUid);
  const openOutgoing = useOpenOrderCount(OrderType.Outgoing, warehouseUid);
  const openTransfers = useOpenOrderCount(OrderType.Transfer, warehouseUid);

  const stockSummary = useLoad(useCallback(() => fetchStockSummary(warehouseUid), [fetchStockSummary, warehouseUid]));
  const recentOrders = useLoad(
    useCallback(() => fetchOrders({ warehouseUid, pageSize: 5 }).then((p) => p.orders), [fetchOrders, warehouseUid]),
  );
  const recentMovements = useLoad(
    useCallback(() => fetchRecentMovements({ warehouseUid, pageSize: 10 }), [fetchRecentMovements, warehouseUid]),
  );

  const openOrdersPath = (type: OrderType) => `/orders?type=${type}&status=${OrderStatus.Pending}${warehouseQuery}`;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h4">Dashboard</Typography>
        <TextField
          label="Warehouse"
          select
          value={warehouseUid ?? ''}
          onChange={(e) => setWarehouse(e.target.value)}
          size="small"
          sx={{ minWidth: 220 }}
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
        <Grid size={{ xs: 12, sm: 6, md: 'grow' }}>
          <StatCard
            label="Total products"
            value={countOf(productCount)}
            caption="All warehouses"
            to="/products"
            icon={<Inventory2Icon color="primary" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 'grow' }}>
          <StatCard
            label="Low stock"
            value={countOf(lowStockCount)}
            caption={`≤ ${LOW_STOCK_THRESHOLD}, all warehouses`}
            to="/products?lowStock=1"
            icon={<WarningAmberIcon color="warning" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 'grow' }}>
          <StatCard
            label="Open incoming"
            value={countOf(openIncoming)}
            to={openOrdersPath(OrderType.Incoming)}
            icon={<CallReceivedIcon color="success" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 'grow' }}>
          <StatCard
            label="Open outgoing"
            value={countOf(openOutgoing)}
            to={openOrdersPath(OrderType.Outgoing)}
            icon={<CallMadeIcon color="info" fontSize="large" />}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4, md: 'grow' }}>
          <StatCard
            label="Open transfers"
            value={countOf(openTransfers)}
            to={openOrdersPath(OrderType.Transfer)}
            icon={<SyncAltIcon color="action" fontSize="large" />}
          />
        </Grid>
      </Grid>

      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Section title="Stock per warehouse" state={stockSummary}>
            {(rows) => <WarehouseStockTable rows={rows} />}
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 7 }}>
          <Section
            title="Recent orders"
            viewAllTo={warehouseUid ? `/orders?warehouse=${warehouseUid}` : '/orders'}
            state={recentOrders}
          >
            {(orders) => (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Created</TableCell>
                      <TableCell>Warehouse</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.uid} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${order.uid}`)}>
                        <TableCell>{new Date(order.created).toLocaleString()}</TableCell>
                        <TableCell>{orderWarehouseLabel(order)}</TableCell>
                        <TableCell>
                          <Chip label={orderTypeLabel(order.type)} color={orderTypeColor(order.type)} variant="outlined" size="small" />
                        </TableCell>
                        <TableCell>
                          <Chip label={orderStatusLabel(order.status)} color={orderStatusColor(order.status)} size="small" />
                        </TableCell>
                        <TableCell align="right">{isTransfer(order) ? '—' : <PriceLabel value={orderTotal(order)} />}</TableCell>
                      </TableRow>
                    ))}
                    {orders.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} align="center">
                          <Typography color="text.secondary">No orders yet.</Typography>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Section>
        </Grid>
        <Grid size={12}>
          <Section title="Latest stock movements" state={recentMovements}>
            {(rows) => <RecentMovementsTable rows={rows} />}
          </Section>
        </Grid>
      </Grid>
    </Container>
  );
}
