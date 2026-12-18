import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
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
import LinearProgress from '@mui/material/LinearProgress';
import IconButton from '@mui/material/IconButton';
import ExposureOutlinedIcon from '@mui/icons-material/ExposureOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { StockStatusChip } from '../components/atoms/StockStatusChip';
import { EmptyTableRow } from '../components/molecules/EmptyTableRow';
import { TablePaginationBar } from '../components/molecules/TablePaginationBar';
import { ProductPicker } from '../components/organisms/ProductPicker';
import { StockAdjustDialog } from '../components/organisms/StockAdjustDialog';
import { usePagination } from '../hooks/usePagination';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatQuantity } from '../lib/numbers';
import { itemCardPath, itemCardState } from '../lib/itemCard';
import { getStockLevel, type Product } from '../types/product';
import type { Stock, StockPage as StockPageResult } from '../types/stock';

const EMPTY_PAGE: StockPageResult = { stocks: [], totalCount: 0 };

export function StockPage() {
  useDocumentTitle('Stock');
  const navigate = useNavigate();
  const { warehouses, categories, fetchStocks, adjustStock } = useInventoryData();
  const { canWrite } = useCurrentUser();

  // Warehouse and category live in the URL so the dashboard can link to a filtered list.
  // A warehouse the user can't read (or an unknown one) means all of them. The product
  // stays local: the picker needs the whole product, not just its uid.
  const [searchParams, setSearchParams] = useSearchParams();
  const warehouseParam = searchParams.get('warehouse') ?? '';
  const warehouseFilter = warehouses.some((w) => w.uid === warehouseParam) ? warehouseParam : '';
  const categoryFilter = searchParams.get('category') ?? '';
  const [productFilter, setProductFilter] = useState<Product | null>(null);
  const [adjusting, setAdjusting] = useState<Stock | null>(null);

  const { page, rowsPerPage, setPage, setRowsPerPage, resetPage } = usePagination();
  const [result, setResult] = useState<StockPageResult>(EMPTY_PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped after an adjustment so the current page is fetched again.
  const [reloadKey, setReloadKey] = useState(0);

  const productUid = productFilter?.uid;

  const updateFilter = (key: 'warehouse' | 'category', value: string) => {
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

  const filtered = !!warehouseFilter || !!categoryFilter || !!productFilter;
  const clearFilters = () => {
    setProductFilter(null);
    setSearchParams(new URLSearchParams(), { replace: true });
    resetPage();
  };

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    fetchStocks({
      warehouseUid: warehouseFilter || undefined,
      categoryUid: categoryFilter || undefined,
      productUid,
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
          setError(err instanceof Error ? err.message : 'Failed to load stock.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [fetchStocks, warehouseFilter, categoryFilter, productUid, page, rowsPerPage, reloadKey]);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Stock
      </Typography>

      <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: 'center' }}>
        <TextField
          label="Warehouse"
          select
          value={warehouseFilter}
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
          label="Category"
          select
          value={categoryFilter}
          onChange={(e) => {
            const value = e.target.value;
            // Drop a selected product that isn't in the new category.
            if (productFilter && value && productFilter.categoryUid !== value) setProductFilter(null);
            updateFilter('category', value);
          }}
          size="small"
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">All categories</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.uid} value={c.uid}>
              {c.caption}
            </MenuItem>
          ))}
        </TextField>
        <ProductPicker
          value={productFilter}
          onChange={(p) => {
            setProductFilter(p);
            resetPage();
          }}
          categoryUid={categoryFilter || undefined}
          label="Product"
          placeholder="All products"
          sx={{ minWidth: 260 }}
        />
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
              <TableCell>Product</TableCell>
              <TableCell>Warehouse</TableCell>
              <TableCell align="right">Quantity</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {result.stocks.map((stock) => (
              <TableRow key={`${stock.warehouseUid}-${stock.productUid}`} hover>
                <TableCell>{stock.productName}</TableCell>
                <TableCell>{stock.warehouseName}</TableCell>
                <TableCell align="right">{formatQuantity(stock.quantity)}</TableCell>
                <TableCell>
                  <StockStatusChip level={getStockLevel(stock.quantity)} />
                </TableCell>
                <TableCell align="right">
                  <IconButton
                    size="small"
                    aria-label="Item card"
                    onClick={() => navigate(itemCardPath(stock.productUid, stock.warehouseUid), { state: itemCardState('stock') })}
                  >
                    <ReceiptLongOutlinedIcon fontSize="small" />
                  </IconButton>
                  {canWrite(stock.warehouseUid) && (
                    <IconButton size="small" aria-label="Adjust stock" onClick={() => setAdjusting(stock)}>
                      <ExposureOutlinedIcon fontSize="small" />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!loading && !error && result.stocks.length === 0 && (
              <EmptyTableRow
                colSpan={5}
                {...(filtered
                  ? { message: 'No stock records match these filters.', action: { label: 'Clear filters', onClick: clearFilters } }
                  : { message: 'No stock records yet.' })}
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

      <StockAdjustDialog
        open={!!adjusting}
        stock={adjusting}
        onClose={() => setAdjusting(null)}
        onSubmit={async (values) => {
          if (!adjusting) return;
          try {
            await adjustStock(adjusting.warehouseUid, adjusting.productUid, values);
          } finally {
            // Reload either way: a refusal such as "Quantity unchanged." usually means this row was stale.
            setReloadKey((k) => k + 1);
          }
        }}
      />
    </Container>
  );
}
