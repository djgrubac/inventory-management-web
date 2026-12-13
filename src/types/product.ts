export interface Product {
  uid: string;
  name: string;
  categoryUid: string;
  price: number;
  // Total over the warehouses the user can read, worked out by the API.
  stockQuantity: number;
  // The API returns null for products saved without a description.
  description: string | null;
}

// Products are paged on the server; any filter left out means "all".
export interface ProductQuery {
  // Part of the name or description.
  search?: string;
  categoryUid?: string;
  // Only products whose stock total is at or below this.
  maxStockQuantity?: number;
  pageNumber?: number;
  pageSize?: number;
}

export interface ProductPage {
  products: Product[];
  totalCount: number;
}

export interface ProductsApiResponse {
  products: Product[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}

// Stock isn't part of the product: it changes only through orders and adjustments.
export interface ProductFormValues {
  name: string;
  categoryUid: string;
  price: number;
  description: string;
}

// There's no reorder-threshold concept on Product, so "low stock" is a
// simple, made-up cutoff rather than a value a backend would define.
export const LOW_STOCK_THRESHOLD = 10;

export type StockLevel = 'out-of-stock' | 'low-stock' | 'in-stock';

export function getStockLevel(quantity: number): StockLevel {
  if (quantity <= 0) return 'out-of-stock';
  if (quantity <= LOW_STOCK_THRESHOLD) return 'low-stock';
  return 'in-stock';
}
