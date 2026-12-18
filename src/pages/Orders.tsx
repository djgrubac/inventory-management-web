import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import LinearProgress from '@mui/material/LinearProgress';
import AddIcon from '@mui/icons-material/Add';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { NewOrderDialog } from '../components/organisms/NewOrderDialog';
import { PriceLabel } from '../components/atoms/PriceLabel';
import { OrderStatusBadge } from '../components/atoms/OrderStatusBadge';
import { OrderTypeTag } from '../components/atoms/OrderTypeTag';
import { EmptyTableRow } from '../components/molecules/EmptyTableRow';
import { TablePaginationBar } from '../components/molecules/TablePaginationBar';
import { usePagination } from '../hooks/usePagination';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatDateTime } from '../lib/dates';
import { formatQuantity } from '../lib/numbers';
import { OrderStatus, OrderType, type OrderPage } from '../types/order';
import { isTransfer, orderStatusLabel, orderTotal, orderWarehouseLabel } from '../lib/orderLabels';

type TypeFilter = 'all' | OrderType;

const EMPTY_PAGE: OrderPage = { orders: [], totalCount: 0 };

export function Orders() {
  useDocumentTitle('Orders');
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
  const tab: TypeFilter =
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

  const filtered = !!warehouseUid || tab !== 'all' || status !== '';
  const clearFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
    resetPage();
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h4" component="h1">
          Orders
        </Typography>
        {writableWarehouses.length > 0 && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            New order
          </Button>
        )}
      </Stack>

      <Stack direction="row" spacing={2} useFlexGap sx={{ mb: 2, alignItems: 'center', flexWrap: 'wrap' }}>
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
        {/* A filter like the two beside it, not tabs: tabs read as switching to another page. */}
        <ToggleButtonGroup
          exclusive
          size="small"
          aria-label="Order type"
          value={tab}
          // null is a click on the selected option; one option always stays selected.
          onChange={(_, v: TypeFilter | null) => {
            if (v !== null) updateFilter('type', v === 'all' ? '' : String(v));
          }}
        >
          <ToggleButton value="all">All types</ToggleButton>
          <ToggleButton value={OrderType.Incoming}>Incoming</ToggleButton>
          <ToggleButton value={OrderType.Outgoing}>Outgoing</ToggleButton>
          <ToggleButton value={OrderType.Transfer}>Transfer</ToggleButton>
        </ToggleButtonGroup>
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
              // The date is a real link: Tab reaches it, and Cmd/Ctrl-click opens the order in a new tab.
              <TableRow key={order.uid} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  <Link component={RouterLink} to={`/orders/${order.uid}`} underline="hover">
                    {formatDateTime(order.created)}
                  </Link>
                </TableCell>
                {!warehouseUid && <TableCell>{orderWarehouseLabel(order)}</TableCell>}
                <TableCell>
                  <OrderTypeTag type={order.type} />
                  {/* A warehouse's list includes transfers into it, so say which way it goes. */}
                  {isTransfer(order) && warehouseUid && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {orderWarehouseLabel(order)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <OrderStatusBadge status={order.status} />
                </TableCell>
                <TableCell align="right">{formatQuantity(order.items.length)}</TableCell>
                <TableCell align="right">{isTransfer(order) ? '—' : <PriceLabel value={orderTotal(order)} />}</TableCell>
              </TableRow>
            ))}
            {!loading && !error && result.orders.length === 0 && (
              <EmptyTableRow
                colSpan={warehouseUid ? 5 : 6}
                {...(filtered
                  ? { message: 'No orders match these filters.', action: { label: 'Clear filters', onClick: clearFilters } }
                  : {
                      message: 'No orders yet.',
                      action: writableWarehouses.length > 0 ? { label: 'New order', onClick: () => setDialogOpen(true) } : undefined,
                    })}
              />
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
