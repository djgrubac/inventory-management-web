import Typography from '@mui/material/Typography';

interface PriceLabelProps {
  value: number;
  currency?: string;
}

export function PriceLabel({ value, currency = 'USD' }: PriceLabelProps) {
  const formatted = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
  // inherit: the same size as the text around it, so prices don't outweigh product names.
  return (
    <Typography component="span" variant="inherit">
      {formatted}
    </Typography>
  );
}
