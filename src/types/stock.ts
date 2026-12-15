export interface Stock {
  warehouseUid: string;
  warehouseName: string;
  productUid: string;
  productName: string;
  quantity: number;
}

export interface StockQuery {
  warehouseUid?: string;
  productUid?: string;
  categoryUid?: string;
  pageNumber?: number;
  pageSize?: number;
}

export interface StockPage {
  stocks: Stock[];
  totalCount: number;
}

export interface StockApiItem {
  warehouse: { uid: string; name: string };
  product: { uid: string; name: string };
  quantity: number;
}

// One warehouse's totals on the dashboard. Value is quantity times the current product price.
export interface WarehouseStockSummary {
  warehouseUid: string;
  warehouseName: string;
  quantity: number;
  value: number;
}

export interface StockSummaryApiItem {
  warehouse: { uid: string; name: string };
  quantity: number;
  value: number;
}

export interface StocksApiResponse {
  stocks: StockApiItem[];
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
}
