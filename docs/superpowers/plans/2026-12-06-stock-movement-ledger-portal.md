# Stock Movement Ledger (Portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The portal half of issue #21:
- an item card page (one product's movements with a running balance)
- an adjust dialog that records a counted total with a reason
- transfer orders on the existing order screens
- products that show the real stock total, with no stock input

**Architecture:**
- Everything follows the existing layout. HTTP calls go in `src/context/InventoryDataContext.tsx`, types in `src/types/*.ts`, pure helpers in `src/lib/*.ts`, and UI in `components/atoms|molecules|organisms` and `pages/`.
- Item card filters live in the URL, as in `pages/Orders.tsx`. Paging state stays local (`usePagination`) and goes back to the first page whenever a filter changes.
- Permission checks go through `CurrentUserContext`. A new `canWriteOrder` mirrors the API's rule: changing a transfer needs Write on both of its warehouses.

**Tech Stack:** React 19, MUI 9, React Router 7, TypeScript 5.8 (strict, `erasableSyntaxOnly`), Vite 6, ESLint 9.

**Spec:** `inventory-management-api/docs/superpowers/specs/2026-12-06-stock-movement-ledger-design.md`, in the API repo on branch `feature/stock-movement-ledger`. Its "Portal (`inventory-management-web`)" section is the part this plan builds. The API half is finished on that branch. Request and response shapes below come from the API code, not from `specification.json`, which is stale.

**Where the work happens:**
- The portal is its own git repo (`djgrubac/inventory-management-web`).
- This plan runs on branch `feature/stock-movement-ledger`, cut from `develop` at `9d304a6`.
- The branch is checked out in a worktree at `<api worktree>/inventory-management-web`, which the API repo ignores. The main portal checkout stays on `develop`.
- The portal PR lands after the API PR.

## Global Constraints

- **No new dependencies.** No `@mui/x`, no date library, no test runner. CI runs `npm run lint` and `npm run build` only.
- **Enums** are `as const` objects plus a type of the same name, as in `types/order.ts` (`erasableSyntaxOnly` forbids `enum`). They travel over the wire as numbers. The values must match the API:
  - `OrderType.Transfer = 3`
  - `StockMovementType { OpeningBalance: 1, Receipt: 2, Dispatch: 3, TransferOut: 4, TransferIn: 5, Adjustment: 6 }`
  - `AdjustmentReason { StockCount: 1, Damaged: 2, Lost: 3, Found: 4, Other: 5 }`
- **Errors:** every failed request is turned into an `Error` by `apiError(response, action)`, so ProblemDetails text reaches the screen. That includes validation messages, a 403's `detail` and a 409's `detail`.
- **Dates:** the item card sends UTC ISO strings for local midnights. `from` is inclusive. `to` is exclusive, so the portal sends the midnight after the chosen "To" day.
- **Item card paging:** 25 rows by default, using the existing `TablePaginationBar` options (10, 25, 50). The API's maximum is 100.
- **Adjust note:** at most 500 characters, and it can't be blank when the reason is Other. Send `null` when it is empty after trimming.
- **Signed quantities** use a real minus sign (U+2212): `+5`, `−3`, `0`.
- **API messages the UI will show as returned:**
  - `Quantity unchanged.`
  - `A note is required when the reason is Other.`
  - `This product has stock history and can't be deleted.`
  - `You need write access to both warehouses of this transfer.`
  - `Stock changed at the same time. Please try again.` (409)
  - `The order changed at the same time. Please reload it and try again.` (409)
- **Done for every task:**
  - `npm run lint` shows 0 errors. The two existing `react-refresh/only-export-components` warnings in the context files are expected.
  - `npm run build` ends with `✓ built in`. The existing chunk-size warning is expected.

## API contract (from the code on `feature/stock-movement-ledger`)

| Call | Request | Response |
|---|---|---|
| `GET /api/stocks/movements` | query: `productUid`, `warehouseUid?`, `from?`, `to?`, `type?`, `pageNumber`, `pageSize` | `{ productUid, productName, openingBalance, closingBalance, movements: StockMovementDTO[], pageNumber, pageSize, totalCount, totalPages }` |
| `PUT /api/stocks/adjust` | `{ warehouseUid, productUid, countedQuantity, reason, note }` | 204 |
| `POST /api/orders` | `{ type, warehouseUid, destinationWarehouseUid }`, where the destination is required for Transfer and must be `null` otherwise | 201 with the order uid |
| `GET /api/orders`, `GET /api/orders/{uid}` | unchanged | `OrderDTO` gains `destinationWarehouse: { uid, name, … } \| null`. `warehouse.name` is always set. |
| `POST /api/products`, `PUT /api/products/{uid}` | `stockQuantity` removed | unchanged |
| `GET /api/products` | unchanged | `stockQuantity` = total over the caller's readable warehouses |

`StockMovementDTO` is `{ uid, occurredAt, warehouse: { uid, name }, type, quantity, runningBalance, reason: AdjustmentReason | null, note: string | null, orderUid: string | null, otherWarehouse: { uid, name } | null, user: string | null }`. Notes on the fields:
- `otherWarehouse` is set on Transfer out and Transfer in rows only, and it's shown even when the caller can't read that warehouse.
- `user` is null for rebuilt history.
- `openingBalance` is the balance just before `from`, or 0 when there's no `from`.
- `closingBalance` is the balance just before `to`, or the current balance when there's no `to`.

## Review Focus

1. **Time zones near midnight.** "Today" and the default range must use the *local* date. `new Date().toISOString().slice(0, 10)` is wrong: it gives yesterday or tomorrow for part of the day east or west of UTC. A movement saved a moment ago must appear in the default range, and setting From = To = today must show today's movements. *(Checked in Task 5.)*
2. **A cleared date means no limit, not the default.** The default range applies only when `from` or `to` is missing from the URL. Clearing "From" shows the full history, with an opening balance of 0 and the caption "Start of history". *(Checked in Task 5.)*
3. **A user who can read only one side of a transfer.**
   - Warehouse names come from the order itself, not from the `warehouses` list, which only holds readable warehouses.
   - "Back to orders" lands on a warehouse they can read.
   - They see no edit, Complete or Cancel buttons.
   *(Checked in Tasks 3 and 4.)*
4. **Adjust inputs that look valid but aren't.** Save stays disabled, with the reason shown, for each of these:
   - counted total equal to the current quantity ("Quantity unchanged")
   - a negative or decimal count
   - no reason chosen
   - reason Other with a whitespace-only note

   If the row was stale and the server still answers "Quantity unchanged.", that message appears in the dialog. *(Checked in Task 2.)*
5. **Stale product totals.** The product list loads once when the app starts. After an adjustment or a completed order, Products and the Dashboard's "Needs attention" must show the new totals without a page reload. *(Checked in Tasks 1 and 2.)*

---

### Task 1: Products show the real total, with no stock input

**Files:**
- Modify: `src/types/product.ts` (remove `stockQuantity` from `ProductFormValues`; `Product.stockQuantity` stays as the computed total)
- Modify: `src/components/organisms/ProductFormDialog.tsx`
- Modify: `src/context/InventoryDataContext.tsx`
- Modify: `src/pages/Products.tsx`

**Interfaces:**
- Produces: `refreshProducts(): Promise<void>` on the inventory context. It loads `GET /api/products` again and replaces `products`. Tasks 2 and 4 rely on it being called after stock changes.

- [ ] **Step 1: Remove the stock input from `ProductFormDialog`.** Drop the "Stock quantity" field, its check in `isValid`, and its branch in `handleChange`. When editing, prefill only `{ name, categoryUid, price, description }` instead of spreading the whole product, so no stray `uid` or `stockQuantity` goes into the request body.
- [ ] **Step 2: Update the product calls in `InventoryDataContext`.**
  - Move the existing product load into `refreshProducts`, call it on mount, and expose it.
  - `addProduct`, `updateProduct` and `deleteProduct` throw `await apiError(response, …)` instead of the status-only message.
  - `addProduct` adds the new product locally with `stockQuantity: 0`.
  - Call `refreshProducts()` after `adjustStock` succeeds, and after `changeOrderStatus` succeeds with `OrderStatus.Completed`. Use a fire-and-forget call that `console.error`s a failure; the action itself already succeeded.
- [ ] **Step 3: Show delete errors on the Products page.**
  - Today `deleteProduct` is called without `await` and any rejection is lost.
  - Await it, and on failure show the message in an `Alert severity="error"` above the table, which the user can close (`onClose`).
  - This is how "This product has stock history and can't be deleted." reaches the user.
- [ ] **Step 4: Run `npm run lint` and `npm run build`.** Expected: 0 lint errors, and `✓ built in`.
- [ ] **Step 5: Check in the app** (if it's running, see Task 6):
  - Add a product: the dialog has no stock field, and the new row shows 0.
  - Edit a product: the save succeeds.
  - Delete a product with movements: the alert shows the stock-history message.
- [ ] **Step 6: Commit.**

```bash
git add src/types/product.ts src/components/organisms/ProductFormDialog.tsx src/context/InventoryDataContext.tsx src/pages/Products.tsx
git commit -m "Show real product stock totals and drop the stock input"
```

### Task 2: Adjust to a counted total with a reason

**Files:**
- Create: `src/types/stockMovement.ts`
- Create: `src/lib/stockMovementLabels.ts`
- Modify: `src/context/InventoryDataContext.tsx` (`adjustStock`)
- Modify: `src/components/organisms/StockAdjustDialog.tsx`
- Modify: `src/pages/Stock.tsx`

**Interfaces:**
- Consumes: `refreshProducts` (Task 1), which is already called after `adjustStock`.
- Produces:

```ts
// types/stockMovement.ts
export const StockMovementType = { OpeningBalance: 1, Receipt: 2, Dispatch: 3, TransferOut: 4, TransferIn: 5, Adjustment: 6 } as const;
export type StockMovementType = (typeof StockMovementType)[keyof typeof StockMovementType];
export const AdjustmentReason = { StockCount: 1, Damaged: 2, Lost: 3, Found: 4, Other: 5 } as const;
export type AdjustmentReason = (typeof AdjustmentReason)[keyof typeof AdjustmentReason];
export interface StockAdjustValues { countedQuantity: number; reason: AdjustmentReason; note: string; }

// lib/stockMovementLabels.ts
export function adjustmentReasonLabel(reason: AdjustmentReason): string;   // "Stock count" | "Damaged" | "Lost" | "Found" | "Other"
export function movementTypeLabel(type: StockMovementType): string;        // "Opening balance" | "Receipt" | "Dispatch" | "Transfer out" | "Transfer in" | "Adjustment"
export function formatSignedQuantity(quantity: number): string;           // 5 → "+5", -3 → "−3" (U+2212), 0 → "0"

// InventoryDataContext
adjustStock: (warehouseUid: string, productUid: string, values: StockAdjustValues) => Promise<void>;
```

- [ ] **Step 1: Create the types and labels above.** Selects list their options with `Object.values(AdjustmentReason)` and `Object.values(StockMovementType)`.
- [ ] **Step 2: Change `adjustStock`** to send `{ warehouseUid, productUid, countedQuantity, reason, note: values.note.trim() || null }`.
- [ ] **Step 3: Rebuild `StockAdjustDialog`.**
  - New props: `{ open, stock: Stock | null, onClose, onSubmit: (values: StockAdjustValues) => Promise<void> }`. The product and warehouse names come from `stock`.
  - Body, top to bottom:
    - `{productName} @ {warehouseName}`
    - "Current quantity: {stock.quantity}"
    - a "Counted quantity" number field (`min 0`, `step 1`, autofocus). It starts **empty**, so nobody saves the current figure by accident.
    - a live "Difference: {formatSignedQuantity(counted − current)}", coloured `success.main` when positive and `error.main` when negative. When the difference is 0 it reads "Quantity unchanged".
    - a "Reason" select that starts empty
    - a "Note" field: multiline, `maxLength 500`. Its helper text shows "Required when the reason is Other" when that reason is chosen, followed by a `{length}/500` counter.
  - Save is enabled only when all of these hold:
    - the count is an integer ≥ 0
    - the difference isn't 0
    - a reason is chosen
    - the note isn't blank when the reason is Other

  Server errors show in the existing `Alert`.
- [ ] **Step 4: Wire it into `Stock.tsx`.** `onSubmit={(values) => adjustStock(adjusting.warehouseUid, adjusting.productUid, values)}`, then bump `reloadKey` as it does today.
- [ ] **Step 5: Run `npm run lint` and `npm run build`.** Expected: 0 lint errors, and `✓ built in`.
- [ ] **Step 6: Check in the app** (Review Focus 4 and 5):
  - Save stays disabled for each of these: an empty count, `-1`, `2.5`, the current quantity, no reason, and Other with the note `"   "`.
  - A count 3 below the current quantity shows "Difference: −3".
  - Saving with reason Damaged updates the Stock row.
  - Products then shows the new total without a reload.
- [ ] **Step 7: Commit.**

```bash
git add src/types/stockMovement.ts src/lib/stockMovementLabels.ts src/context/InventoryDataContext.tsx src/components/organisms/StockAdjustDialog.tsx src/pages/Stock.tsx
git commit -m "Adjust stock to a counted total with a required reason"
```

### Task 3: Transfer orders: labels, create and list

**Files:**
- Modify: `src/types/order.ts`
- Modify: `src/lib/orderLabels.ts`
- Modify: `src/context/InventoryDataContext.tsx` (`toOrder`, `createOrder`)
- Modify: `src/components/organisms/NewOrderDialog.tsx`
- Modify: `src/pages/Orders.tsx`
- Modify: `src/pages/Dashboard.tsx`

**Interfaces:**
- Produces:

```ts
// types/order.ts
OrderType = { Incoming: 1, Outgoing: 2, Transfer: 3 }
interface Order {
  …existing fields;
  warehouseName: string;
  // Transfers only; null for incoming and outgoing orders.
  destinationWarehouseUid: string | null;
  destinationWarehouseName: string | null;
}
interface OrderApiItem {
  …;
  warehouse: { uid: string; name: string };
  destinationWarehouse: { uid: string; name: string } | null;
}

// lib/orderLabels.ts
orderTypeLabel(type): string;                                   // adds "Transfer"
export function orderTypeColor(type: OrderType): 'primary' | 'secondary' | 'info';  // Incoming, Outgoing, Transfer
export function isTransfer(order: Pick<Order, 'type'>): boolean;
export function orderWarehouseLabel(order: Order): string;      // "North → South" for transfers, else "North"

// InventoryDataContext
createOrder: (type: OrderType, warehouseUid: string, destinationWarehouseUid?: string) => Promise<string>;
```

- [ ] **Step 1: Update the types, `toOrder` and the order labels as above.** `createOrder` sends `destinationWarehouseUid: destinationWarehouseUid ?? null`.
- [ ] **Step 2: Add transfers to `NewOrderDialog`.**
  - Add a Transfer type option. It's disabled, with the helper text "Transfers need Write on two warehouses.", when fewer than two warehouses are passed in (the list is already the writable ones).
  - When Transfer is chosen:
    - the warehouse field is labelled "Source warehouse"
    - a "Destination warehouse" select appears. It starts empty, lists the passed-in warehouses except the source, and is required.
  - Changing the source to the chosen destination clears the destination.
  - `onSubmit: (type, warehouseUid, destinationWarehouseUid?: string) => Promise<void>`.
- [ ] **Step 3: Update `Orders.tsx`.**
  - Add a "Transfer" tab, and accept `type=3` when the tab is read from the URL.
  - The Type cell becomes an outlined `Chip` (`orderTypeLabel`, `orderTypeColor`). For transfers, a `caption` line with `orderWarehouseLabel(order)` sits under it.
  - The Total cell shows `—` for transfers.
  - Pass the destination through to `createOrder`.
- [ ] **Step 4: Update `Dashboard.tsx`'s recent orders.**
  - The Warehouse cell uses `orderWarehouseLabel(order)`, which comes from the order, so it works for a user who can read only one side.
  - Type uses the same chip as Orders.
  - Total shows `—` for transfers.
- [ ] **Step 5: Run `npm run lint` and `npm run build`.** Expected: 0 lint errors, and `✓ built in`.
- [ ] **Step 6: Check in the app:**
  - Create a transfer North → South. It opens the order page.
  - Back on Orders, the transfer is listed under North's All and Transfer tabs, with the "North → South" hint and a total of `—`.
  - Switch to South: the transfer is listed there too.
- [ ] **Step 7: Commit.**

```bash
git add src/types/order.ts src/lib/orderLabels.ts src/context/InventoryDataContext.tsx src/components/organisms/NewOrderDialog.tsx src/pages/Orders.tsx src/pages/Dashboard.tsx
git commit -m "Create and list transfer orders"
```

### Task 4: Transfer orders: detail page, both-warehouse rule, 409s

**Files:**
- Modify: `src/context/CurrentUserContext.tsx`
- Modify: `src/pages/OrderDetail.tsx`

**Interfaces:**
- Consumes: `Order` fields, `isTransfer` and `orderWarehouseLabel` (Task 3), and `refreshProducts` (Task 1, already called after Complete).
- Produces: `canWriteOrder: (order: Pick<Order, 'warehouseUid' | 'destinationWarehouseUid'>) => boolean` on the current-user context. It is true when the user can write the source and, for a transfer, the destination too.

- [ ] **Step 1: Add `canWriteOrder`** to `CurrentUserContext`, built on `canWrite`.
- [ ] **Step 2: Update `OrderDetail.tsx`.**
  - The heading reads "Transfer order" (from `orderTypeLabel`).
  - The subtitle uses names from the order, not `warehouses.find`:
    - transfers: `From {warehouseName} → To {destinationWarehouseName} · Created …`
    - other orders: `{warehouseName} · Created …`
  - For transfers, hide the "Total:" line and the Unit price and Total columns, and adjust the empty-row `colSpan` to match.
  - `editable = isOrderEditable(order.status) && canWriteOrder(order)`.
  - The confirm text for completing a transfer is "Completing this order will move its items from {warehouseName} to {destinationWarehouseName}. This cannot be undone."
  - "Back to orders" goes to `?warehouse=` the source if it's in `warehouses` (readable), otherwise the destination.
- [ ] **Step 3: Handle 409s.**
  - In `run`, after a failed action, set the error message as today, then reload the order and ignore any reload failure.
  - A 409 ("The order changed at the same time…") then shows its message next to the current state of the order.
  - Add item, remove item and status changes all go through `run`.
- [ ] **Step 4: Run `npm run lint` and `npm run build`.** Expected: 0 lint errors, and `✓ built in`.
- [ ] **Step 5: Check in the app** (Review Focus 3):
  - Add two products to the transfer and complete it. Stock moves from North to South, and Products totals don't change.
  - As a user with Write on North only, open a pending transfer: no edit, Complete or Cancel controls.
  - As a user with Read on South only: the transfer opens from South's list, shows "From North → To South", and "Back to orders" returns to South.
- [ ] **Step 6: Commit.**

```bash
git add src/context/CurrentUserContext.tsx src/pages/OrderDetail.tsx
git commit -m "Show transfer orders and require write access to both warehouses"
```

### Task 5: Item card page and its ways in

**Files:**
- Modify: `src/types/stockMovement.ts` (movement and page types)
- Create: `src/lib/dates.ts`
- Create: `src/lib/itemCard.ts`
- Modify: `src/context/InventoryDataContext.tsx` (`fetchStockMovements`)
- Create: `src/pages/ItemCard.tsx`
- Modify: `src/App.tsx` (route)
- Modify: `src/pages/Stock.tsx`, `src/components/molecules/ProductTableRow.tsx`, `src/components/organisms/ProductTable.tsx`, `src/pages/Products.tsx` (buttons that open the card)

**Interfaces:**
- Consumes: `StockMovementType`, `AdjustmentReason`, `movementTypeLabel`, `adjustmentReasonLabel` and `formatSignedQuantity` (Task 2).
- Produces:

```ts
// types/stockMovement.ts
export interface StockMovement {        // the API row, used as is
  uid: string; occurredAt: string;
  warehouse: { uid: string; name: string };
  type: StockMovementType; quantity: number; runningBalance: number;
  reason: AdjustmentReason | null; note: string | null;
  orderUid: string | null;
  otherWarehouse: { uid: string; name: string } | null;
  user: string | null;
}
export interface StockMovementQuery { productUid: string; warehouseUid?: string; from?: string; to?: string; type?: StockMovementType; pageNumber?: number; pageSize?: number; }
export interface StockMovementPage { productName: string; openingBalance: number; closingBalance: number; movements: StockMovement[]; totalCount: number; }
export interface StockMovementsApiResponse extends StockMovementPage { productUid: string; pageNumber: number; pageSize: number; totalPages: number; }

// lib/dates.ts (all dates are local "YYYY-MM-DD" strings, as <input type="date"> uses)
export function todayLocal(): string;                          // from getFullYear/getMonth/getDate, never toISOString
export function addDays(date: string, days: number): string;
export function localMidnightIso(date: string): string;        // new Date(y, m - 1, d).toISOString()
export function formatLocalDate(date: string): string;         // new Date(y, m - 1, d).toLocaleDateString()

// lib/itemCard.ts
export const ITEM_CARD_DEFAULT_DAYS = 30;
export function itemCardPath(productUid: string, warehouseUid?: string): string; // "/products/{uid}/card" plus "?warehouse={uid}" when given

// InventoryDataContext (a stable useCallback, like fetchOrders)
fetchStockMovements: (query: StockMovementQuery) => Promise<StockMovementPage>;
```

- [ ] **Step 1: Add the types, `lib/dates.ts`, `lib/itemCard.ts` and `fetchStockMovements`** (`GET /api/stocks/movements?${toQueryString(query)}`, errors via `apiError(response, 'load stock movements')`).
- [ ] **Step 2: Build `pages/ItemCard.tsx`** at route `/products/:productUid/card`, registered in `App.tsx`.
  - **URL filters**, read with `useSearchParams` and written with `replace: true`. Every change resets to the first page.
    - `warehouse`: a uid, or empty for all warehouses.
    - `type`: a number, or empty.
    - `from` and `to`: `YYYY-MM-DD`. These need the one rule the page itself has to get right:

```ts
// Missing from the URL → the default range. Present but empty → no limit.
const from = searchParams.get('from') ?? addDays(today, -(ITEM_CARD_DEFAULT_DAYS - 1));
const to = searchParams.get('to') ?? today;   // `today` = todayLocal(), computed once on mount
// Writing a date filter always calls next.set(key, value), even for '', so a cleared field stays cleared.
```

  - **Request:**
    - `from: from ? localMidnightIso(from) : undefined`
    - `to: to ? localMidnightIso(addDays(to, 1)) : undefined`
    - `type`, `warehouseUid` (omit when empty), `pageNumber: page + 1`, `pageSize: rowsPerPage`
    - `usePagination(25)`
    - Skip the request when `from > to` (plain string comparison), and show "Must be on or after From" under the To field instead.
    - Use the same ignore-stale-response effect as `Orders.tsx`.
  - **Filter row:**
    - a Warehouse select: "All warehouses" plus `warehouses`. Use `value={warehouses.length ? warehouse : ''}` as Orders does.
    - From and To as `TextField type="date"` with `slotProps={{ inputLabel: { shrink: true } }}`
    - a Type select: "All types" plus the six types
  - **Header:**
    - the title "Item card", with the product name under it (from the response, or the `products` list while the first page is loading)
    - two `StatCard`s:
      - "Opening balance", with the caption "Start of {formatLocalDate(from)}", or "Start of history" when `from` is empty
      - "Closing balance", with the caption "End of {formatLocalDate(to)}", or "Now" when `to` is empty

    `StatCard` has no caption prop. Put the caption in the `label` text ("Opening balance · Start of 6 Nov 2026") rather than changing the molecule.
  - **Table columns:**
    - Date: `toLocaleString()`
    - Warehouse: only when viewing all warehouses
    - Type: `movementTypeLabel`
    - Quantity: right-aligned, `formatSignedQuantity`, coloured like the adjust dialog
    - Balance: right-aligned, `runningBalance`
    - Reason: the reason label, with the note as `text.secondary` under it
    - Source: a MUI `Link` (`component={RouterLink}`) to `/orders/{orderUid}` with the text "Order", followed by ` → {otherWarehouse.name}` for Transfer out or ` ← {otherWarehouse.name}` for Transfer in
    - User: `user ?? '—'`

    The empty state reads "No movements in this range." The `colSpan` follows the visible columns.
  - **Errors** show in an `Alert` above the table. An unknown product or an unreadable warehouse comes back as 404 with the API's message.
- [ ] **Step 3: Add the ways in.** Each is an `IconButton` with `HistoryIcon` (`@mui/icons-material/History`) and `aria-label="Item card"`. They're shown to everyone, since Read access is enough.
  - **Stock rows:** placed before the adjust button. Goes to `itemCardPath(stock.productUid, stock.warehouseUid)`.
  - **Product rows:** add `onOpenCard?: (product: Product) => void` to `ProductTableRow`, threaded through `ProductTable`. `Products.tsx` passes `(p) => navigate(itemCardPath(p.uid))`.
- [ ] **Step 4: Run `npm run lint` and `npm run build`.** Expected: 0 lint errors, and `✓ built in`.
- [ ] **Step 5: Check in the app** (Review Focus 1 and 2):
  - From a Stock row, the card opens for that warehouse with the last 30 days. Today's adjustment and transfer appear, and each row's balance equals the opening balance plus the quantities so far. Closing = opening + the sum of the page's quantities (or every page's, when there are several).
  - Set From = To = today: only today's rows.
  - Clear From: the opening balance is 0 and the caption reads "Start of history".
  - The Type filter hides rows but leaves the balances alone.
  - A transfer row's "Order" link opens the order, and browser Back restores the same filters.
  - From a Products row, the card opens for all warehouses, with a Warehouse column.
- [ ] **Step 6: Commit.**

```bash
git add src/types/stockMovement.ts src/lib/dates.ts src/lib/itemCard.ts src/context/InventoryDataContext.tsx src/pages/ItemCard.tsx src/App.tsx src/pages/Stock.tsx src/components/molecules/ProductTableRow.tsx src/components/organisms/ProductTable.tsx src/pages/Products.tsx
git commit -m "Add the item card page with running balances"
```

### Task 6: End-to-end check and final verification

**Files:** none, unless a check finds a bug. A fix goes in the task that owns the code, as an extra commit.

- [ ] **Step 1: Start the API and portal locally.**
  - API: from the main API checkout, on `feature/stock-movement-ledger` with the database migrated, run `dotnet run --project src/Web`. It listens on `http://localhost:5000`.
  - Portal: from this worktree, run `npm run dev`. It serves `http://localhost:5173`, which is the origin the API's CORS allows.
  - Sign in through Auth0 in the browser.
  - If the API can't start (no migrated database) or no sign-in is available, skip to Step 3 and report the checks as not run.
- [ ] **Step 2: Run the spec's end-to-end script.** As Staff with Write on two warehouses:
  - complete an incoming and an outgoing order
  - adjust with a reason
  - create a transfer with two products and complete it
  - open the item card from Stock and from Products, and check the balances and links

  Repeat as a user with Read on one warehouse only: they see the transfer, the Adjust and order-edit controls are hidden, and the API refuses those actions.
- [ ] **Step 3: Run `npm run lint` and `npm run build`** on the final tree. Expected: 0 lint errors, and `✓ built in`. Run `git status`: it should be clean.
