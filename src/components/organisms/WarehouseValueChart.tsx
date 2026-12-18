import { useNavigate } from 'react-router-dom';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { BarChart } from '@mui/x-charts/BarChart';
import type { WarehouseStockSummary } from '../../types/stock';
import { formatQuantity } from '../../lib/numbers';

const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
const full = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const ROW_HEIGHT = 36;

interface WarehouseValueChartProps {
  rows: WarehouseStockSummary[];
}

// Stock value per warehouse as ranked horizontal bars, largest first, in one colour.
// A bar opens the Stock page filtered to that warehouse.
export function WarehouseValueChart({ rows }: WarehouseValueChartProps) {
  const navigate = useNavigate();
  const theme = useTheme();
  // Phones get a narrower name column (long names are cut with an ellipsis) and more headroom,
  // since the value label after the longest bar takes a bigger share of a narrow plot.
  const narrow = useMediaQuery(theme.breakpoints.down('sm'));
  const ranked = [...rows].sort((a, b) => b.value - a.value);
  // Rows are keyed by uid: names are optional and not unique, and a band axis merges equal keys.
  const nameByUid = new Map(ranked.map((r) => [r.warehouseUid, r.warehouseName || 'Unnamed warehouse']));

  if (ranked.length === 0) {
    return (
      <Paper variant="outlined" sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="text.secondary">No stock yet.</Typography>
      </Paper>
    );
  }

  return (
    <Paper variant="outlined" sx={{ px: 1, py: 1 }}>
      <BarChart
        dataset={ranked.map((r) => ({ uid: r.warehouseUid, value: r.value }))}
        layout="horizontal"
        height={ranked.length * ROW_HEIGHT + 40}
        // The right margin holds the value label after the longest bar, however narrow the card.
        margin={{ left: 8, right: 56, top: 8, bottom: 8 }}
        yAxis={[
          {
            scaleType: 'band',
            dataKey: 'uid',
            valueFormatter: (uid: string) => nameByUid.get(uid) ?? '',
            width: narrow ? 120 : 220,
            tickLabelStyle: { fontSize: 12 },
          },
        ]}
        // Headroom past the longest bar so its outside value label is not clipped.
        xAxis={[{ position: 'none', min: 0, max: ranked[0].value * (narrow ? 1.4 : 1.18) || 1 }]}
        series={[
          {
            dataKey: 'value',
            label: 'Value at current price',
            // The CSS variable, so the bars follow light and dark mode.
            color: (theme.vars ?? theme).palette.primary.main,
            barLabel: (item) => (item.value == null ? null : compact.format(item.value)),
            barLabelPlacement: 'outside',
            valueFormatter: (value, { dataIndex }) =>
              value == null ? '' : `${full.format(value)} · ${formatQuantity(ranked[dataIndex].quantity)} units`,
          },
        ]}
        grid={{ vertical: false }}
        hideLegend
        borderRadius={4}
        onItemClick={(_, item) => navigate(`/stock?warehouse=${ranked[item.dataIndex].warehouseUid}`)}
        sx={{ '& .MuiBarElement-root': { cursor: 'pointer' } }}
      />
    </Paper>
  );
}
