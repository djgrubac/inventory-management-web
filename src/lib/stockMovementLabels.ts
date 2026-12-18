import { AdjustmentReason, StockMovementType } from '../types/stockMovement';
import { formatQuantity } from './numbers';

const MOVEMENT_TYPE_LABELS: Record<StockMovementType, string> = {
  [StockMovementType.OpeningBalance]: 'Opening balance',
  [StockMovementType.Receipt]: 'Receipt',
  [StockMovementType.Dispatch]: 'Dispatch',
  [StockMovementType.TransferOut]: 'Transfer out',
  [StockMovementType.TransferIn]: 'Transfer in',
  [StockMovementType.Adjustment]: 'Adjustment',
};

const ADJUSTMENT_REASON_LABELS: Record<AdjustmentReason, string> = {
  [AdjustmentReason.StockCount]: 'Stock count',
  [AdjustmentReason.Damaged]: 'Damaged',
  [AdjustmentReason.Lost]: 'Lost',
  [AdjustmentReason.Found]: 'Found',
  [AdjustmentReason.Other]: 'Other',
};

export function movementTypeLabel(type: StockMovementType): string {
  return MOVEMENT_TYPE_LABELS[type] ?? 'Unknown';
}

export function adjustmentReasonLabel(reason: AdjustmentReason): string {
  return ADJUSTMENT_REASON_LABELS[reason] ?? 'Unknown';
}

// "+5", "−1,250" (a real minus sign, U+2212) or "0".
export function formatSignedQuantity(quantity: number): string {
  if (quantity > 0) return `+${formatQuantity(quantity)}`;
  if (quantity < 0) return `−${formatQuantity(Math.abs(quantity))}`;
  return '0';
}

// Theme colour for a signed quantity: green in, red out.
export function signedQuantityColor(quantity: number): 'success.main' | 'error.main' | 'text.primary' {
  if (quantity > 0) return 'success.main';
  if (quantity < 0) return 'error.main';
  return 'text.primary';
}
