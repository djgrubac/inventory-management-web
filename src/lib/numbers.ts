// "1,182", not "1182": a missing separator makes 7466 and 746 look alike.
const QUANTITY = new Intl.NumberFormat('en-US');

export function formatQuantity(value: number): string {
  return QUANTITY.format(value);
}
