import { useNavigate } from 'react-router-dom';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { PriceLabel } from '../atoms/PriceLabel';
import type { WarehouseStockSummary } from '../../types/stock';

interface WarehouseStockTableProps {
  rows: WarehouseStockSummary[];
}

// Stock per warehouse; a row opens the Stock page filtered to that warehouse.
export function WarehouseStockTable({ rows }: WarehouseStockTableProps) {
  const navigate = useNavigate();

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Warehouse</TableCell>
            <TableCell align="right">Quantity</TableCell>
            <TableCell align="right">Value (at current price)</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.warehouseUid}
              hover
              sx={{ cursor: 'pointer' }}
              onClick={() => navigate(`/stock?warehouse=${row.warehouseUid}`)}
            >
              <TableCell>{row.warehouseName}</TableCell>
              <TableCell align="right">{row.quantity.toLocaleString()}</TableCell>
              <TableCell align="right">
                <PriceLabel value={row.value} />
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={3} align="center">
                <Typography color="text.secondary">No stock yet.</Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
