// The item card opens on this many days, ending today.
export const ITEM_CARD_DEFAULT_DAYS = 30;

// The pages that open the item card. Passed as router state, so the card's back
// button can name where it goes and return to that list as the user left it.
export type ItemCardOrigin = 'stock' | 'products' | 'dashboard';

export function itemCardState(from: ItemCardOrigin): { from: ItemCardOrigin } {
  return { from };
}

// With a warehouse the card shows that warehouse only; without one, every warehouse the user can read.
export function itemCardPath(productUid: string, warehouseUid?: string): string {
  const path = `/products/${productUid}/card`;
  return warehouseUid ? `${path}?warehouse=${warehouseUid}` : path;
}
