import { useNavigate } from 'react-router-dom';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { itemCardPath } from '../../lib/itemCard';
import { formatSignedQuantity, movementTypeLabel, signedQuantityColor } from '../../lib/stockMovementLabels';
import type { RecentMovement } from '../../types/stockMovement';

interface RecentMovementsTableProps {
  rows: RecentMovement[];
}

// The latest stock movements across products; a row opens that product's item card for its warehouse.
export function RecentMovementsTable({ rows }: RecentMovementsTableProps) {
  const navigate = useNavigate();

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>When</TableCell>
            <TableCell>Product</TableCell>
            <TableCell>Warehouse</TableCell>
            <TableCell>Type</TableCell>
            <TableCell align="right">Quantity</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((movement) => (
            <TableRow
              key={movement.uid}
              hover
              sx={{ cursor: 'pointer' }}
              onClick={() => navigate(itemCardPath(movement.product.uid, movement.warehouse.uid))}
            >
              <TableCell>{new Date(movement.occurredAt).toLocaleString()}</TableCell>
              <TableCell>{movement.product.name}</TableCell>
              <TableCell>{movement.warehouse.name}</TableCell>
              <TableCell>{movementTypeLabel(movement.type)}</TableCell>
              <TableCell align="right" sx={{ color: signedQuantityColor(movement.quantity), fontWeight: 500 }}>
                {formatSignedQuantity(movement.quantity)}
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} align="center">
                <Typography color="text.secondary">No movements yet.</Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
