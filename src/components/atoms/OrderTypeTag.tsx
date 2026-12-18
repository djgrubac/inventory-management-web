import Box from '@mui/material/Box';
import SouthWestOutlinedIcon from '@mui/icons-material/SouthWestOutlined';
import NorthEastOutlinedIcon from '@mui/icons-material/NorthEastOutlined';
import SwapHorizOutlinedIcon from '@mui/icons-material/SwapHorizOutlined';
import { OrderType } from '../../types/order';
import { orderTypeLabel } from '../../lib/orderLabels';

const ICONS = {
  [OrderType.Incoming]: SouthWestOutlinedIcon,
  [OrderType.Outgoing]: NorthEastOutlinedIcon,
  [OrderType.Transfer]: SwapHorizOutlinedIcon,
};

// An order type is a category, not a state, so it is plain text with a direction arrow:
// colour stays for the statuses that need someone.
export function OrderTypeTag({ type }: { type: OrderType }) {
  const Icon = ICONS[type];
  return (
    // Top-aligned: an icon on the text baseline would make the row taller.
    <Box
      component="span"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'text.secondary', whiteSpace: 'nowrap', verticalAlign: 'top' }}
    >
      {Icon && <Icon aria-hidden sx={{ fontSize: 16 }} />}
      {orderTypeLabel(type)}
    </Box>
  );
}
