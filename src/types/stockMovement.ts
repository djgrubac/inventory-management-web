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

// One row of the item card, as the API returns it.
export interface StockMovement {
  uid: string;
  occurredAt: string;
  product: { uid: string; name: string };
  warehouse: { uid: string; name: string };
  type: StockMovementType;
  // Signed: positive in, negative out. Never 0.
  quantity: number;
  // The balance after this row over every movement in scope; a type filter hides rows, not their quantities.
  runningBalance: number;
  reason: AdjustmentReason | null;
  note: string | null;
  orderUid: string | null;
  // Transfers only: where the stock went to or came from, even if the user can't read it.
  otherWarehouse: { uid: string; name: string } | null;
  // Name, else email; null for opening balances and ids that match no user (shown as "System").
  user: string | null;
}

// from is inclusive and to exclusive, both UTC ISO strings. No warehouse = every readable one.
export interface StockMovementQuery {
  productUid: string;
  warehouseUid?: string;
  from?: string;
  to?: string;
  type?: StockMovementType;
  pageNumber?: number;
  pageSize?: number;
}

// The dashboard's feed: every product's latest movements, newest first. The API sends no
// running balance without a product.
export type RecentMovement = Omit<StockMovement, 'runningBalance'>;

export interface RecentMovementQuery {
  warehouseUid?: string;
  pageSize?: number;
}

export interface StockMovementPage {
  productName: string;
  // The balance just before from (0 without from), and just before to (the current balance without to).
  openingBalance: number;
  closingBalance: number;
  movements: StockMovement[];
  totalCount: number;
}

export interface StockMovementsApiResponse extends StockMovementPage {
  productUid: string;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}
