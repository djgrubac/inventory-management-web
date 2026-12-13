# Dashboard Overview (Portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the home page into an at-a-glance overview (web#3): open orders by type, stock quantity and value per warehouse, recent orders, latest movements, a warehouse filter, and links from every widget to its pre-filtered list.

**Architecture:**
- **HTTP calls** stay in `src/context/InventoryDataContext.tsx` as stable `useCallback` fetches; two new ones call the API half's endpoints.
- **Each dashboard widget loads on its own** through a small `useLoad` hook, so one slow or failing request doesn't block the rest.
- **List pages keep their filters in the URL** (as `Orders` already does), so dashboard links open them pre-filtered.

**Tech Stack:** React 19, MUI 9, React Router 7, TypeScript 5.8 (strict, `erasableSyntaxOnly`), Vite 6, ESLint 9.

**Spec:** `inventory-management-api/docs/superpowers/specs/2026-12-13-dashboard-overview-design.md` (API repo, branch `feature/dashboard-overview`). The API half is `inventory-management-api/docs/superpowers/plans/2026-12-13-dashboard-overview-api.md` and lands first.

## Global Constraints

- **Branch:** `feature/dashboard-overview` in this repo, cut from `develop`.
- **No new dependencies.** No test runner: each task is verified by `npm run lint`, `npm run build` and the listed manual checks in the browser.
- **API contract (from the API half):**
  - `GET /api/stocks/summary?warehouseUid=` → `[{ warehouse: { uid, name }, quantity, value }]`
  - `GET /api/stocks/movements?sort=newest&warehouseUid=&pageSize=` (no `productUid`) → the usual page; `productUid`, `productName`, `openingBalance`, `closingBalance` and each row's `runningBalance` are `null`. Every row now has `product: { uid, name }`.
- **Low stock** stays `maxStockQuantity = LOW_STOCK_THRESHOLD` (10), over all warehouses; it ignores the dashboard's warehouse filter.
- **Value** is labelled "at current price" and shown with `PriceLabel`.
- **Errors** go through `apiError(response, '<action>')`.
- **Commits:** end each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A `?warehouse=` the user can't read or that doesn't exist** (old bookmark, shared link) must fall back to "All warehouses", not an empty or broken page — Dashboard, Orders and Stock. Each task's manual check opens such a URL.
2. **The item card must look and behave as before** after `StockMovement` gains `product`. Task 1's manual check opens one.
3. **Orders without `?warehouse=`** now lists every readable warehouse, and "New order" still defaults to a writable warehouse. Task 2's check.
4. **Changing the dashboard filter quickly** must not let an older response overwrite a newer one (`useLoad`'s ignore flag). Task 3's check switches warehouses twice in a row.
5. **Clearing the low-stock chip on Products** removes `lowStock` from the URL and lists all products again. Task 2's check.

---

### Task 1: Types and fetches for the new endpoints

**Files:**
- Modify: `src/types/stock.ts`, `src/types/stockMovement.ts`, `src/context/InventoryDataContext.tsx`

**Interfaces:**
- Produces:
  - `export interface WarehouseStockSummary { warehouseUid: string; warehouseName: string; quantity: number; value: number }` (`stock.ts`)
  - `StockMovement` gains `product: { uid: string; name: string }` (`runningBalance` stays `number`: the item card always passes a product)
  - `export type RecentMovement = Omit<StockMovement, 'runningBalance'>` and `export interface RecentMovementQuery { warehouseUid?: string; pageSize?: number }` (`stockMovement.ts`)
  - context: `fetchStockSummary: (warehouseUid?: string) => Promise<WarehouseStockSummary[]>`
  - context: `fetchRecentMovements: (query: RecentMovementQuery) => Promise<RecentMovement[]>` — calls `/api/stocks/movements?sort=newest&…`, returns `data.movements`

- [ ] **Step 1: Add the types and the two `useCallback` fetches** (same shape as `fetchStocks`; error actions `'load stock summary'` and `'load recent movements'`), and add both to `InventoryDataContextValue` and the provider value.
- [ ] **Step 2: Verify** — Run: `npm run lint && npm run build`. Expected: no errors.
- [ ] **Step 3: Manual check** — with the API branch running, open an item card: rows, balances and filters unchanged.
- [ ] **Step 4: Commit**

```bash
git add src/types/stock.ts src/types/stockMovement.ts src/context/InventoryDataContext.tsx
git commit -m "Fetch stock per warehouse and the latest movements"
```

---

### Task 2: Filters in the URL on Orders, Stock and Products

**Files:**
- Modify: `src/pages/Orders.tsx`, `src/pages/Stock.tsx`, `src/pages/Products.tsx`

**Interfaces:**
- Produces (URLs the dashboard links to):
  - `/orders?warehouse=<uid>&type=<1|2|3>&status=<2|3|4>` — all optional; no `warehouse` = all readable warehouses
  - `/stock?warehouse=<uid>&category=<uid>`
  - `/products?category=<uid>&lowStock=1`

- [ ] **Step 1: Orders.** `warehouseUid = searchParams.get('warehouse') ?? ''` and keep it only if it is in `warehouses`; drop the `warehouses[0]` fallback and the `if (!warehouseUid) return` guard; pass `warehouseUid || undefined`. Add "All warehouses" (`value=""`) to the select. Add a Status select (All / Pending / Completed / Cancelled, labels from `orderStatusLabel`) bound to `?status=`; extend `updateFilter`'s key to `'warehouse' | 'type' | 'status'`. Empty-state text: "No orders match these filters."
- [ ] **Step 2: Stock.** Replace `warehouseFilter` / `categoryFilter` state with `?warehouse=` / `?category=` (same `setSearchParams(…, { replace: true })` + `resetPage()` pattern as Orders; ignore a warehouse uid not in `warehouses`). The product filter stays local state (the picker needs the product object). Keep "picking a category drops a product from another category".
- [ ] **Step 3: Products.** Replace `categoryFilter` with `?category=`. Read `lowStock = searchParams.get('lowStock') === '1'`; when set pass `maxStockQuantity: LOW_STOCK_THRESHOLD` and show a `Chip` "Low stock (≤ 10)" whose `onDelete` removes the param and resets the page. Search stays local.
- [ ] **Step 4: Verify** — Run: `npm run lint && npm run build`. Expected: no errors.
- [ ] **Step 5: Manual check** — `/orders` lists all warehouses and "New order" defaults to a writable one; `/orders?type=1&status=2` shows only pending incoming; `/orders?warehouse=<random-uuid>` falls back to all; `/stock?warehouse=<uid>` pre-selects it; `/products?lowStock=1` shows the chip and only ≤ 10, and deleting the chip shows all; Back from an order detail keeps the Orders filters.
- [ ] **Step 6: Commit**

```bash
git add src/pages/Orders.tsx src/pages/Stock.tsx src/pages/Products.tsx
git commit -m "Keep list filters in the URL so other pages can link to them"
```

---

### Task 3: Dashboard widgets and warehouse filter

**Files:**
- Create: `src/hooks/useLoad.ts`
- Create: `src/components/organisms/WarehouseStockTable.tsx`, `src/components/organisms/RecentMovementsTable.tsx`
- Modify: `src/components/molecules/StatCard.tsx`, `src/pages/Dashboard.tsx`

**Interfaces:**
- Consumes: Task 1's `fetchStockSummary`, `fetchRecentMovements`, `WarehouseStockSummary`, `RecentMovement`; Task 2's URLs; existing `fetchOrders`, `fetchProducts`, `itemCardPath` (`src/lib/itemCard.ts`), `movementTypeLabel` / `formatSignedQuantity` / `signedQuantityColor` (`src/lib/stockMovementLabels.ts`), `PriceLabel`.
- Produces:
  - `useLoad<T>(load: () => Promise<T>): { data: T | null; loading: boolean; error: string | null }` — reruns when `load` changes (callers memoize it with `useCallback`); ignores results from a superseded run.
  - `StatCard` gains optional `to?: string` (whole card is a router link via `CardActionArea component={RouterLink}`) and `caption?: string`.
  - `WarehouseStockTable({ rows }: { rows: WarehouseStockSummary[] })` — columns Warehouse, Quantity, Value (header "Value (at current price)"); row → `/stock?warehouse=<uid>`.
  - `RecentMovementsTable({ rows }: { rows: RecentMovement[] })` — columns When, Product, Warehouse, Type, Quantity (signed, coloured); row → `itemCardPath(product.uid, warehouse.uid)`.

- [ ] **Step 1: `useLoad`** — the `ignore`-flag effect pattern the pages already use, wrapped once.
- [ ] **Step 2: `StatCard` link and caption.**
- [ ] **Step 3: The two table organisms**, each with an empty-state row ("No stock yet." / "No movements yet.").
- [ ] **Step 4: Dashboard.**
  - Header: "Dashboard" title + Warehouse select ("All warehouses" + `warehouses`) bound to `?warehouse=` (unknown uid → all). `w = warehouseUid || undefined`; `wq = w ? '&warehouse=' + w : ''`.
  - Stat cards (one `useLoad` each, value `'-'` while loading or on error):
    - Total products → `/products` (`fetchProducts({ pageSize: 1 }).totalCount`)
    - Low stock, caption "≤ 10, all warehouses" → `/products?lowStock=1`
    - Open incoming / Open outgoing / Open transfers → `/orders?type=<t>&status=2${wq}` (`fetchOrders({ warehouseUid: w, type: t, status: OrderStatus.Pending, pageSize: 1 }).totalCount`)
  - "Stock per warehouse": `WarehouseStockTable` from `fetchStockSummary(w)`.
  - "Recent orders": the existing table from `fetchOrders({ warehouseUid: w, pageSize: 5 })`, with a "View all" link → `/orders${w ? '?warehouse=' + w : ''}`.
  - "Latest movements": `RecentMovementsTable` from `fetchRecentMovements({ warehouseUid: w, pageSize: 10 })`; no "View all".
  - Each section shows its own `LinearProgress` while loading and an `Alert` on error. Drop the "Warehouses" and "Pending orders" cards (replaced by the table and the three open-order cards).
- [ ] **Step 5: Verify** — Run: `npm run lint && npm run build`. Expected: no errors.
- [ ] **Step 6: Manual check** — every widget renders with data; picking a warehouse updates the URL and every widget except Total products / Low stock; switching warehouses twice quickly ends on the last one's numbers; `/?warehouse=<random-uuid>` shows all; each card, table row and "View all" opens the right pre-filtered page; open-order counts match the Orders page with the same filters.
- [ ] **Step 7: Commit**

```bash
git add src/hooks/useLoad.ts src/components/molecules/StatCard.tsx src/components/organisms/WarehouseStockTable.tsx src/components/organisms/RecentMovementsTable.tsx src/pages/Dashboard.tsx
git commit -m "Show stock, orders and movements on the dashboard (web#3)"
```
