import type { StockLevel } from '../../types/product';
import { StatusBadge, type BadgeTone } from './StatusBadge';

// In stock is the normal state, so it shows nothing: the rows that need attention stand out.
const BADGES: Record<Exclude<StockLevel, 'in-stock'>, { label: string; tone: BadgeTone }> = {
  'low-stock': { label: 'Low stock', tone: 'attention' },
  'out-of-stock': { label: 'Out of stock', tone: 'danger' },
};

interface StockStatusChipProps {
  level: StockLevel;
}

export function StockStatusChip({ level }: StockStatusChipProps) {
  if (level === 'in-stock') return null;
  const { label, tone } = BADGES[level];
  return <StatusBadge label={label} tone={tone} />;
}
