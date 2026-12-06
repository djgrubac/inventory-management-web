// The values match the API's enums, which travel over the wire as numbers.
export const StockMovementType = {
  OpeningBalance: 1,
  Receipt: 2,
  Dispatch: 3,
  TransferOut: 4,
  TransferIn: 5,
  Adjustment: 6,
} as const;
export type StockMovementType = (typeof StockMovementType)[keyof typeof StockMovementType];

// Why an adjustment changed stock. Other needs a note saying what happened.
export const AdjustmentReason = {
  StockCount: 1,
  Damaged: 2,
  Lost: 3,
  Found: 4,
  Other: 5,
} as const;
export type AdjustmentReason = (typeof AdjustmentReason)[keyof typeof AdjustmentReason];

// What someone counted on the shelf; the API records the difference from the current balance.
export interface StockAdjustValues {
  countedQuantity: number;
  reason: AdjustmentReason;
  note: string;
}

export const ADJUST_NOTE_MAX_LENGTH = 500;
