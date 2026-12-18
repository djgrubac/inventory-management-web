import type { ReactNode } from 'react';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import LinearProgress from '@mui/material/LinearProgress';
import { ProductTableRow } from '../molecules/ProductTableRow';
import { EmptyTableRow } from '../molecules/EmptyTableRow';
import type { Category } from '../../types/category';
import type { Product } from '../../types/product';

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  onEdit?: (product: Product) => void;
  onDelete?: (product: Product) => void;
  onOpenCard?: (product: Product) => void;
  footer?: ReactNode;
  // Shows a progress bar and holds back the empty row.
  loading?: boolean;
  // What the empty table says, and how to get rows back (e.g. clear the search).
  emptyMessage?: string;
  emptyAction?: { label: string; onClick: () => void };
}

export function ProductTable({
  products,
  categories,
  onEdit,
  onDelete,
  onOpenCard,
  footer,
  loading = false,
  emptyMessage = 'No products yet.',
  emptyAction,
}: ProductTableProps) {
  const categoryCaption = (categoryUid: string) => categories.find((c) => c.uid === categoryUid)?.caption ?? 'Uncategorized';

  return (
    <TableContainer component={Paper} variant="outlined">
      {loading && <LinearProgress />}
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Category</TableCell>
            <TableCell align="right">Quantity</TableCell>
            <TableCell align="right">Unit price</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {products.map((product) => (
            <ProductTableRow
              key={product.uid}
              product={product}
              categoryCaption={categoryCaption(product.categoryUid)}
              onEdit={onEdit}
              onDelete={onDelete}
              onOpenCard={onOpenCard}
            />
          ))}
          {!loading && products.length === 0 && <EmptyTableRow colSpan={6} message={emptyMessage} action={emptyAction} />}
        </TableBody>
      </Table>
      {footer}
    </TableContainer>
  );
}
