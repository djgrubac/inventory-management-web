import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import InputAdornment from '@mui/material/InputAdornment';
import Alert from '@mui/material/Alert';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import { useInventoryData } from '../context/InventoryDataContext';
import { useCurrentUser } from '../context/CurrentUserContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { ProductTable } from '../components/organisms/ProductTable';
import { ProductFormDialog } from '../components/organisms/ProductFormDialog';
import { ConfirmDialog } from '../components/molecules/ConfirmDialog';
import { TablePaginationBar } from '../components/molecules/TablePaginationBar';
import { usePagination, useResetPageOnChange } from '../hooks/usePagination';
import { itemCardPath } from '../lib/itemCard';
import type { Product, ProductPage } from '../types/product';

const EMPTY_PAGE: ProductPage = { products: [], totalCount: 0 };

export function Products() {
  const navigate = useNavigate();
  const { categories, fetchProducts, addProduct, updateProduct, deleteProduct } = useInventoryData();
  const { canEditCatalog, canDeleteProducts } = useCurrentUser();

  const [search, setSearch] = useState('');
  // Trimmed, so a trailing space doesn't count as a new search.
  const debouncedSearch = useDebouncedValue(search.trim());
  const [categoryFilter, setCategoryFilter] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  // Why the last delete was refused, e.g. the product has stock history.
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { page, rowsPerPage, setPage, setRowsPerPage, resetPage } = usePagination();
  // A new search starts on the first page, once the typing has settled.
  useResetPageOnChange(debouncedSearch, resetPage);

  const [result, setResult] = useState<ProductPage>(EMPTY_PAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Bumped after a create, edit or delete so the current page is fetched again.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(null);
    fetchProducts({
      search: debouncedSearch || undefined,
      categoryUid: categoryFilter || undefined,
      pageNumber: page + 1,
      pageSize: rowsPerPage,
    })
      .then((data) => {
        if (ignore) return;
        // A delete can empty the last page: show the one before it instead.
        if (data.products.length === 0 && page > 0) {
          setPage(page - 1);
          return;
        }
        setResult(data);
      })
      .catch((err) => {
        console.error(err);
        if (!ignore) {
          setResult(EMPTY_PAGE);
          setError(err instanceof Error ? err.message : 'Failed to load products.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [fetchProducts, debouncedSearch, categoryFilter, page, rowsPerPage, reloadKey, setPage]);

  const reload = () => setReloadKey((k) => k + 1);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setDialogOpen(true);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h4">Products</Typography>
        {canEditCatalog && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Add product
          </Button>
        )}
      </Stack>

      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          placeholder="Search by name or description"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{ width: 320, maxWidth: '100%' }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <TextField label="Category" select value={categoryFilter} onChange={(e) => {
            setCategoryFilter(e.target.value);
            resetPage();
          }} size="small" sx={{ minWidth: 200 }}>
          <MenuItem value="">All categories</MenuItem>
          {categories.map((c) => (
            <MenuItem key={c.uid} value={c.uid}>
              {c.caption}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {deleteError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setDeleteError(null)}>
          {deleteError}
        </Alert>
      )}

      <ProductTable
        products={result.products}
        loading={loading}
        categories={categories}
        onEdit={canEditCatalog ? openEdit : undefined}
        onDelete={canDeleteProducts ? setDeleting : undefined}
        onOpenCard={(p) => navigate(itemCardPath(p.uid))}
        footer={
          <TablePaginationBar
            count={result.totalCount}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
          />
        }
      />

      <ProductFormDialog
        open={dialogOpen}
        product={editing}
        categories={categories}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (values) => {
          if (editing) await updateProduct(editing.uid, values);
          else await addProduct(values);
          reload();
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Delete product"
        description={`Are you sure you want to delete "${deleting?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const product = deleting;
          setDeleting(null);
          setDeleteError(null);
          try {
            await deleteProduct(product.uid);
            reload();
          } catch (err) {
            console.error(err);
            setDeleteError(err instanceof Error ? err.message : 'Failed to delete the product.');
          }
        }}
      />
    </Container>
  );
}
