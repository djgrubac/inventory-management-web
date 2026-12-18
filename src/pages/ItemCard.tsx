import { useEffect, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import LinearProgress from '@mui/material/LinearProgress';
import Skeleton from '@mui/material/Skeleton';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useInventoryData } from '../context/InventoryDataContext';
import { StatCard } from '../components/molecules/StatCard';
import { TablePaginationBar } from '../components/molecules/TablePaginationBar';
import { usePagination } from '../hooks/usePagination';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { addDays, formatDate, formatDateTime, formatLocalDate, isValidLocalDate, localMidnightIso, todayLocal } from '../lib/dates';
import { formatQuantity } from '../lib/numbers';
import { ITEM_CARD_DEFAULT_DAYS, type ItemCardOrigin } from '../lib/itemCard';
import { adjustmentReasonLabel, formatSignedQuantity, movementTypeLabel, signedQuantityColor } from '../lib/stockMovementLabels';
import { StockMovementType, type StockMovement, type StockMovementPage } from '../types/stockMovement';

const MOVEMENT_TYPES = Object.values(StockMovementType);

const BACK_LABELS: Record<ItemCardOrigin, string> = {
  stock: 'Back to stock',
  products: 'Back to products',
  dashboard: 'Back to dashboard',
};

type FilterKey = 'warehouse' | 'type' | 'from' | 'to';

// A date filter from the URL. Empty means "no limit"; missing or malformed (a
// truncated link, say) means the default, so a bad link can't break the page.
function dateFilter(value: string | null, fallback: string): string {
  if (value === '') return '';
  return value !== null && isValidLocalDate(value) ? value : fallback;
}

// The item card: one product's stock movements, oldest first, with a running
// balance. Filters live in the URL so the browser's Back button from an order
// returns to the same view.
export function ItemCard() {
  const { productUid = '' } = useParams<{ productUid: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { warehouses, fetchStockMovements } = useInventoryData();

  // Fixed for the life of the page, so the default range doesn't move at midnight.
  const [today] = useState(todayLocal);

  const [searchParams, setSearchParams] = useSearchParams();
  const warehouseUid = searchParams.get('warehouse') ?? '';
  const typeParam = Number(searchParams.get('type'));
  const type = MOVEMENT_TYPES.find((t) => t === typeParam);
  const from = dateFilter(searchParams.get('from'), addDays(today, -(ITEM_CARD_DEFAULT_DAYS - 1)));
  const to = dateFilter(searchParams.get('to'), today);
  const rangeInvalid = !!from && !!to && from > to;

  const { page, rowsPerPage, setPage, setRowsPerPage, resetPage } = usePagination();
  // null until a page has loaded, and after an error: the balances then show "—", not a made-up 0.
  const [result, setResult] = useState<StockMovementPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!productUid || rangeInvalid) {
      // Nothing is fetched, so nothing is loading; a cancelled request won't clear these.
      setLoading(false);
      setError(null);
      return;
    }

    let ignore = false;
    setLoading(true);
    setError(null);
    fetchStockMovements({
      productUid,
      warehouseUid: warehouseUid || undefined,
      from: from ? localMidnightIso(from) : undefined,
      // "To" is a whole day in the form; the API's bound is exclusive, so send the next midnight.
      to: to ? localMidnightIso(addDays(to, 1)) : undefined,
      type,
      pageNumber: page + 1,
      pageSize: rowsPerPage,
    })
      .then((data) => {
        if (!ignore) setResult(data);
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) {
          setResult(null);
          setError(err instanceof Error ? err.message : 'Failed to load stock movements.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [fetchStockMovements, productUid, warehouseUid, from, to, type, page, rowsPerPage, rangeInvalid]);

  // An empty range can hide older history (a product that hasn't moved lately looks
  // like it never moved), so look up the last movement before it, as a hint.
  const rangeEmpty = !!result && result.totalCount === 0 && !loading && !error && !rangeInvalid;
  const [lastBefore, setLastBefore] = useState<string | null>(null);

  useEffect(() => {
    setLastBefore(null);
    if (!rangeEmpty || !from) return;

    let ignore = false;
    const before = { productUid, warehouseUid: warehouseUid || undefined, type, to: localMidnightIso(from) };
    // Oldest first, so the last movement is on the last one-row page.
    fetchStockMovements({ ...before, pageSize: 1 })
      .then((first) => (first.totalCount > 0 ? fetchStockMovements({ ...before, pageNumber: first.totalCount, pageSize: 1 }) : null))
      .then((last) => {
        if (!ignore) setLastBefore(last?.movements[0]?.occurredAt ?? null);
      })
      .catch((err) => {
        // Only a hint: the page works without it.
        console.error(err);
      });

    return () => {
      ignore = true;
    };
  }, [fetchStockMovements, productUid, warehouseUid, type, from, rangeEmpty]);

  const updateFilter = (key: FilterKey, value: string) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        // A cleared date stays in the URL as empty, meaning "no limit"; a missing one means the default.
        if (value || key === 'from' || key === 'to') next.set(key, value);
        else next.delete(key);
        return next;
      },
      // Keep the router state: it says which list the back button returns to.
      { replace: true, state: location.state },
    );
    resetPage();
  };

  // Both dates cleared: every movement, from the start of history until now.
  const showAllHistory = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('from', '');
        next.set('to', '');
        return next;
      },
      // Keep the router state: it says which list the back button returns to.
      { replace: true, state: location.state },
    );
    resetPage();
  };

  // Opened from a list: go back to it as it was (filters, page). Opened any other way
  // (a link, a new tab): go to the product list. Either way the button says which.
  const origin = (location.state as { from?: ItemCardOrigin } | null)?.from;
  const knownOrigin = origin && origin in BACK_LABELS ? origin : undefined;
  const backLabel = BACK_LABELS[knownOrigin ?? 'products'];
  const goBack = () => {
    if (knownOrigin && location.key !== 'default') navigate(-1);
    else navigate('/products');
  };

  const productName = result?.productName ?? '';
  useDocumentTitle(productName ? `${productName} · Item card` : 'Item card');
  const showWarehouse = !warehouseUid;
  const columnCount = showWarehouse ? 8 : 7;
  const shown = rangeInvalid ? null : result;
  const rows = shown?.movements ?? [];
  const openingLabel = `Opening balance · ${from ? `Start of ${formatLocalDate(from)}` : 'Start of history'}`;
  const closingLabel = `Closing balance · ${to ? `End of ${formatLocalDate(to)}` : 'Now'}`;

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={goBack} sx={{ mb: 2 }}>
        {backLabel}
      </Button>

      {/* Named after the product, so two item cards in two tabs can be told apart. The name
          comes with the movements; without it (the load failed) the page is just "Item card". */}
      {(productName || !error) && (
        <Typography sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: 'text.secondary' }}>Item card</Typography>
      )}
      <Typography variant="h4" component="h1">
        {productName || (error ? 'Item card' : <Skeleton width={320} />)}
      </Typography>

      <Stack direction="row" spacing={2} sx={{ my: 2, alignItems: 'flex-start', flexWrap: 'wrap', rowGap: 2 }}>
        <TextField
          label="Warehouse"
          select
          value={warehouses.length ? warehouseUid : ''}
          onChange={(e) => updateFilter('warehouse', e.target.value)}
          size="small"
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All warehouses</MenuItem>
          {warehouses.map((w) => (
            <MenuItem key={w.uid} value={w.uid}>
              {w.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="From"
          type="date"
          value={from}
          onChange={(e) => updateFilter('from', e.target.value)}
          size="small"
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="To"
          type="date"
          value={to}
          onChange={(e) => updateFilter('to', e.target.value)}
          error={rangeInvalid}
          helperText={rangeInvalid ? 'Must be on or after From' : undefined}
          size="small"
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Type"
          select
          value={type ?? ''}
          onChange={(e) => updateFilter('type', e.target.value)}
          size="small"
          sx={{ minWidth: 180 }}
        >
          <MenuItem value="">All types</MenuItem>
          {MOVEMENT_TYPES.map((t) => (
            <MenuItem key={t} value={t}>
              {movementTypeLabel(t)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <StatCard label={openingLabel} value={shown ? formatQuantity(shown.openingBalance) : '—'} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <StatCard label={closingLabel} value={shown ? formatQuantity(shown.closingBalance) : '—'} />
        </Grid>
      </Grid>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TableContainer component={Paper} variant="outlined">
        {loading && <LinearProgress />}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              {showWarehouse && <TableCell>Warehouse</TableCell>}
              <TableCell>Type</TableCell>
              <TableCell align="right">Quantity</TableCell>
              <TableCell align="right">Balance</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Source</TableCell>
              <TableCell>User</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((movement) => (
              <TableRow key={movement.uid} hover>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(movement.occurredAt)}</TableCell>
                {showWarehouse && <TableCell>{movement.warehouse.name}</TableCell>}
                <TableCell>{movementTypeLabel(movement.type)}</TableCell>
                <TableCell align="right" sx={{ color: signedQuantityColor(movement.quantity), fontWeight: 500 }}>
                  {formatSignedQuantity(movement.quantity)}
                </TableCell>
                <TableCell align="right">{formatQuantity(movement.runningBalance)}</TableCell>
                <TableCell>
                  {movement.reason ? adjustmentReasonLabel(movement.reason) : ''}
                  {movement.note && (
                    <Typography variant="body2" color="text.secondary">
                      {movement.note}
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <MovementSource movement={movement} />
                </TableCell>
                {/* No user: an opening balance, or history from the old login, so not a person here. */}
                <TableCell>{movement.user ?? 'System'}</TableCell>
              </TableRow>
            ))}
            {!loading && !error && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount} align="center" sx={{ py: 3 }}>
                  <Typography color="text.secondary">No movements in this range.</Typography>
                  {lastBefore && (
                    <Typography variant="body2" color="text.secondary">
                      The last one before it was on {formatDate(lastBefore)}.
                    </Typography>
                  )}
                  {(from || to) && !rangeInvalid && (
                    <Button size="small" sx={{ mt: 1 }} onClick={showAllHistory}>
                      Show all history
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePaginationBar
          count={shown?.totalCount ?? 0}
          page={page}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={setRowsPerPage}
        />
      </TableContainer>
    </Container>
  );
}

// A link to the order behind a movement; transfers also say where the stock went or came from.
function MovementSource({ movement }: { movement: StockMovement }) {
  if (!movement.orderUid) return <>{'—'}</>;

  const other = movement.otherWarehouse?.name;
  const direction =
    other && movement.type === StockMovementType.TransferOut
      ? ` → ${other}`
      : other && movement.type === StockMovementType.TransferIn
        ? ` ← ${other}`
        : '';

  return (
    <>
      <Link component={RouterLink} to={`/orders/${movement.orderUid}`}>
        Order
      </Link>
      {direction}
    </>
  );
}
