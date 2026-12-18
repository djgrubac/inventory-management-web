import { Link as RouterLink } from 'react-router-dom';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Link from '@mui/material/Link';
import Divider from '@mui/material/Divider';
import { formatQuantity } from '../../lib/numbers';

export interface OpenOrdersFigure {
  label: string;
  // null while loading or after an error.
  count: number | null;
  to: string;
}

interface OpenOrdersCardProps {
  figures: OpenOrdersFigure[];
}

// Pending orders by type in one card; each figure links to the matching Orders list.
export function OpenOrdersCard({ figures }: OpenOrdersCardProps) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Open orders
        </Typography>
        <Stack direction="row" divider={<Divider orientation="vertical" flexItem />} spacing={2}>
          {figures.map((figure) => (
            // Equal shares, centred: the row reads evenly from edge to edge.
            <Link
              key={figure.label}
              component={RouterLink}
              to={figure.to}
              underline="hover"
              color="inherit"
              sx={{ flex: 1, textAlign: 'center' }}
            >
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                {figure.count == null ? '-' : formatQuantity(figure.count)}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {figure.label}
              </Typography>
            </Link>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
