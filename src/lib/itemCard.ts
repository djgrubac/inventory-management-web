// The item card opens on this many days, ending today.
export const ITEM_CARD_DEFAULT_DAYS = 30;

// With a warehouse the card shows that warehouse only; without one, every warehouse the user can read.
export function itemCardPath(productUid: string, warehouseUid?: string): string {
  const path = `/products/${productUid}/card`;
  return warehouseUid ? `${path}?warehouse=${warehouseUid}` : path;
}
