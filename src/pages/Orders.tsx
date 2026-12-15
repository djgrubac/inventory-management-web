import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import AddIcon from '@mui/icons-material/Add';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { NewOrderDialog } from '../components/organisms/NewOrderDialog';
import { PriceLabel } from '../components/atoms/PriceLabel';
import { TablePaginationBar } from '../components/molecules/TablePaginationBar';
import { usePagination } from '../hooks/usePagination';
import { OrderStatus, OrderType, type OrderPage } from '../types/order';
import { isTransfer, orderStatusColor, orderStatusLabel, orderTotal, orderTypeColor, orderTypeLabel, orderWarehouseLabel } from '../lib/orderLabels';

type TabFilter = 'all' | OrderType;

const EMPTY_PAGE: OrderPage = { orders: [], totalCount: 0 };

export function Orders() {
  const navigate = useNavigate();
  const { warehouses, fetchOrders, createOrder } = useInventoryData();
  const { canWrite } = useCurrentUser();
  // New orders can only go to warehouses the user has Write on.
  const writableWarehouses = warehouses.filter((w) => canWrite(w.uid));

  // Warehouse, type and status live in the URL so "Back to orders" from a detail page
  // lands on the same list, and the dashboard can link to a filtered list.
  // No warehouse (or one the user can't read) means every readable warehouse.
  const [searchParams, setSearchParams] = useSearchParams();
  const warehouseParam = searchParams.get('warehouse') ?? '';
  const warehouseUid = warehouses.some((w) => w.uid === warehouseParam) ? warehouseParam : '';
  const typeParam = Number(searchParams.get('type'));
  const tab: TabFilter =
    typeParam === OrderType.Incoming || typeParam === OrderType.Outgoing || typeParam === OrderType.Transfer ? typeParam : 'all';
  const statusParam = Number(searchParams.get('status'));
  const status: OrderStatus | '' =
    statusParam === OrderStatus.Pending || statusParam === OrderStatus.Completed || statusParam === OrderStatus.Cancelled
      ? statusParam
      : '';

  const { page, rowsPerPage, setPage, setRowsPerPage, resetPage } = usePagination();
  const [result, setResult] = useState<OrderPage>(EMPTY_PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    fetchOrders({
      warehouseUid: warehouseUid || undefined,
      type: tab === 'all' ? undefined : tab,
      status: status || undefined,
      pageNumber: page + 1,
      pageSize: rowsPerPage,
    })
      .then((data) => {
        if (!ignore) setResult(data);
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) {
          setResult(EMPTY_PAGE);
          setError(err instanceof Error ? err.message : 'Failed to load orders.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [fetchOrders, warehouseUid, tab, status, page, rowsPerPage]);

  const updateFilter = (key: 'warehouse' | 'type' | 'status', value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
    resetPage();
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h4">Orders</Typography>
        {writableWarehouses.length > 0 && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            New order
          </Button>
        )}
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: 'center' }}>
        <TextField
          label="Warehouse"
          select
          value={warehouseUid}
          onChange={(e) => updateFilter('warehouse', e.target.value)}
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
        <TextField
          label="Status"
          select
          value={status}
          onChange={(e) => updateFilter('status', String(e.target.value))}
          size="small"
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">All statuses</MenuItem>
          {[OrderStatus.Pending, OrderStatus.Completed, OrderStatus.Cancelled].map((s) => (
            <MenuItem key={s} value={s}>
              {orderStatusLabel(s)}
            </MenuItem>
          ))}
        </TextField>
        <Tabs value={tab} onChange={(_, v: TabFilter) => updateFilter('type', v === 'all' ? '' : String(v))}>
          <Tab label="All" value="all" />
          <Tab label="Incoming" value={OrderType.Incoming} />
          <Tab label="Outgoing" value={OrderType.Outgoing} />
          <Tab label="Transfer" value={OrderType.Transfer} />
        </Tabs>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        {loading && <LinearProgress />}
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Created</TableCell>
              {!warehouseUid && <TableCell>Warehouse</TableCell>}
              <TableCell>Type</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Items</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {result.orders.map((order) => (
              <TableRow key={order.uid} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/orders/${order.uid}`)}>
                <TableCell>{new Date(order.created).toLocaleString()}</TableCell>
                {!warehouseUid && <TableCell>{orderWarehouseLabel(order)}</TableCell>}
                <TableCell>
                  <Chip label={orderTypeLabel(order.type)} color={orderTypeColor(order.type)} variant="outlined" size="small" />
                  {/* A warehouse's list includes transfers into it, so say which way it goes. */}
                  {isTransfer(order) && warehouseUid && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {orderWarehouseLabel(order)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Chip label={orderStatusLabel(order.status)} color={orderStatusColor(order.status)} size="small" />
                </TableCell>
                <TableCell align="right">{order.items.length}</TableCell>
                <TableCell align="right">{isTransfer(order) ? '—' : <PriceLabel value={orderTotal(order)} />}</TableCell>
              </TableRow>
            ))}
            {!loading && !error && result.orders.length === 0 && (
              <TableRow>
                <TableCell colSpan={warehouseUid ? 5 : 6} align="center">
                  <Typography color="text.secondary">No orders match these filters.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePaginationBar
          count={result.totalCount}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={setRowsPerPage}
        />
      </TableContainer>

      <NewOrderDialog
        open={dialogOpen}
        warehouses={writableWarehouses}
        defaultWarehouseUid={canWrite(warehouseUid) ? warehouseUid : (writableWarehouses[0]?.uid ?? '')}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (type, uid, destinationUid) => {
          const orderUid = await createOrder(type, uid, destinationUid);
          navigate(`/orders/${orderUid}`);
        }}
      />
    </Container>
  );
}
