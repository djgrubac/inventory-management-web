import Box from '@mui/material/Box';

// attention: needs someone soon (low stock, waiting for access); danger: blocked (out of stock);
// info: in progress (an open order); success: done; neutral: a category such as a role;
// muted: closed and nothing to do (a cancelled order).
export type BadgeTone = 'attention' | 'danger' | 'info' | 'success' | 'neutral' | 'muted';

// Every pair reads at 4.5:1 or better.
const TONES: Record<BadgeTone, { color: string; bgcolor: string }> = {
  attention: { color: 'warning.dark', bgcolor: 'warning.light' },
  danger: { color: 'error.contrastText', bgcolor: 'error.main' },
  info: { color: 'primary.main', bgcolor: 'primary.light' },
  success: { color: 'success.dark', bgcolor: 'success.light' },
  neutral: { color: 'neutral.dark', bgcolor: 'neutral.light' },
  muted: { color: 'neutral.main', bgcolor: 'neutral.light' },
};

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
}

// A small square-cornered label. Colour only the rows that need a person; the normal
// state (in stock, say) gets no badge at all.
export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 20,
        px: 0.75,
        borderRadius: '3px',
        fontSize: 12,
        fontWeight: 600,
        lineHeight: '16px',
        whiteSpace: 'nowrap',
        // Top, not baseline: on the baseline the badge makes a 20px line box taller.
        verticalAlign: 'top',
        ...TONES[tone],
      }}
    >
      {label}
    </Box>
  );
}
