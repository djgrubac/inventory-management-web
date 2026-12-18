import { useNavigate } from 'react-router-dom';
import Paper from '@mui/material/Paper';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import CallReceivedIcon from '@mui/icons-material/CallReceived';
import CallMadeIcon from '@mui/icons-material/CallMade';
import { itemCardPath, itemCardState } from '../../lib/itemCard';
import { formatTimeAgo } from '../../lib/dates';
import { formatSignedQuantity, movementTypeLabel, signedQuantityColor } from '../../lib/stockMovementLabels';
import type { RecentMovement } from '../../types/stockMovement';

interface RecentMovementsListProps {
  rows: RecentMovement[];
  // Off when the dashboard is filtered to one warehouse: every row would repeat it.
  showWarehouse?: boolean;
}

// The newest stock movements as a slim feed; a row opens the product's item card for that warehouse.
export function RecentMovementsList({ rows, showWarehouse = true }: RecentMovementsListProps) {
  const navigate = useNavigate();

  return (
    <Paper variant="outlined">
      <List dense disablePadding>
        {rows.map((movement) => {
          const incoming = movement.quantity > 0;
          return (
            <ListItemButton
              key={movement.uid}
              divider
              onClick={() => navigate(itemCardPath(movement.product.uid, movement.warehouse.uid), { state: itemCardState('dashboard') })}
            >
              <ListItemIcon sx={{ minWidth: 36, color: signedQuantityColor(movement.quantity) }}>
                {incoming ? <CallReceivedIcon fontSize="small" /> : <CallMadeIcon fontSize="small" />}
              </ListItemIcon>
              <ListItemText
                primary={movement.product.name}
                secondary={[showWarehouse && movement.warehouse.name, movementTypeLabel(movement.type), formatTimeAgo(movement.occurredAt)]
                  .filter(Boolean)
                  .join(' · ')}
                slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                sx={{ minWidth: 0, mr: 2 }}
              />
              <Typography sx={{ color: signedQuantityColor(movement.quantity), fontWeight: 500, whiteSpace: 'nowrap' }}>
                {formatSignedQuantity(movement.quantity)}
              </Typography>
            </ListItemButton>
          );
        })}
        {rows.length === 0 && (
          <Typography color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
            No movements yet.
          </Typography>
        )}
      </List>
    </Paper>
  );
}
