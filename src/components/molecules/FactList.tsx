import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

export interface Fact {
  label: string;
  value: ReactNode;
  // The one figure people open the page for (an order's total), set larger.
  emphasis?: boolean;
}

interface FactListProps {
  facts: Fact[];
  sx?: SxProps<Theme>;
}

// A record's key facts in a row of label-over-value columns, wrapping on narrow
// screens. A <dl>, so screen readers pair each label with its value.
export function FactList({ facts, sx = [] }: FactListProps) {
  return (
    <Box
      component="dl"
      sx={[{ display: 'flex', flexWrap: 'wrap', columnGap: 4, rowGap: 2, m: 0 }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {facts.map((fact) => (
        <div key={fact.label}>
          <Typography component="dt" sx={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, color: 'text.secondary' }}>
            {fact.label}
          </Typography>
          <Typography
            component="dd"
            sx={[
              { m: 0, mt: 0.5, color: 'text.primary', fontVariantNumeric: 'tabular-nums' },
              fact.emphasis
                ? { fontSize: 24, lineHeight: '28px', fontWeight: 600 }
                : { fontSize: 14, lineHeight: '20px' },
            ]}
          >
            {fact.value}
          </Typography>
        </div>
      ))}
    </Box>
  );
}
