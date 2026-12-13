# Server-Paged Products (Portal) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No screen needs the whole product list. The portal stops loading products at startup and asks `/api/products` for one page at a time.

**Architecture:**
- **HTTP calls** stay in `src/context/InventoryDataContext.tsx`. A new `fetchProducts(query)` works like `fetchStocks`: it's a stable `useCallback`, and pages call it from a `useEffect` with an `ignore` flag.
- **Product pickers** become one search-as-you-type `ProductPicker` organism.
- **Warehouses and categories** keep loading once at startup.

**Tech Stack:** React 19, MUI 9, React Router 7, TypeScript 5.8 (strict, `erasableSyntaxOnly`), Vite 6, ESLint 9.

**Spec:** `inventory-management-api/docs/superpowers/specs/2026-12-13-server-paged-products-design.md` (API repo, branch `feature/server-paged-products`). The API half is in `inventory-management-api/docs/superpowers/plans/2026-12-13-server-paged-products-api.md` and lands first.

## Global Constraints

- **Branch:** `feature/server-paged-products` in this repo, cut from `develop`.
- **No new dependencies:** no TanStack Query or other caching library. CI runs only `npm run lint` and `npm run build`. There is no test runner, so each task is verified by lint, build and the listed manual checks.
- **API contract:**
  - `GET /api/products?search=&categoryUid=&maxStockQuantity=&pageNumber=&pageSize=` → `{ products: Product[], pageNumber, pageSize, totalPages, totalCount }`
  - `pageSize` is at most 100.
  - `Product` (`src/types/product.ts`) is unchanged.
- **Errors** go through `apiError(response, 'load products')`.
- **Picker:** 20 results per search, using `useDebouncedValue`'s default 300 ms delay. It fetches only while open, so opening a page sends no picker request.
- **Needs attention:** `maxStockQuantity = LOW_STOCK_THRESHOLD` (10), the same rule as `getStockLevel`.
- **Until Task 5,** the old startup `refreshProducts` gets the new paged response. Pages not yet migrated may break at runtime in between; lint and build stay green.
- **Commits:** end each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Opening the Stock page or an order must send no `/api/products` request** until the picker is opened or typed in. Task 2's manual check watches the network log.
2. **Typing a search on page 2 or later** (Products, Users) sends one request, for page 1 with the new term. Today it sends one with the old term too. Covered by the checks in Tasks 3 and 6.
3. **Deleting the only product on the last page** must step back a page, not show an empty table. Task 3's check.
4. **On the Stock page, picking a category drops a selected product from another category,** as today, and the picker then searches inside the new category. Task 2's check.
5. **After choosing a product in a picker,** reopening it must list products, not search for that product's own name. The picker searches `''` while the input equals the selected product's name. Task 2's check.

---

### Task 1: Product page types and `fetchProducts`

**Files:**
- Modify: `src/types/product.ts`
- Modify: `src/context/InventoryDataContext.tsx`

**Interfaces:**
- Produces (in `src/types/product.ts`):
  - `ProductQuery { search?: string; categoryUid?: string; maxStockQuantity?: number; pageNumber?: number; pageSize?: number }`
  - `ProductPage { products: Product[]; totalCount: number }`
  - `ProductsApiResponse { products: Product[]; pageNumber: number; pageSize: number; totalPages: number; totalCount: number }`
- Produces (context): `fetchProducts: (query: ProductQuery) => Promise<ProductPage>`, a stable `useCallback` on `[apiFetch]` that calls `` `/api/products?${toQueryString(query)}` ``.

- [ ] **Step 1: Add the three types and `fetchProducts`.** Add `fetchProducts` to `InventoryDataContextValue` and the memoized value. Leave the existing `products` state alone; Task 5 removes it.
- [ ] **Step 2: Verify.** Run `npm run lint && npm run build`. Expected: both exit 0.
- [ ] **Step 3: Commit:** `git commit -m "Add fetchProducts for paged product queries"`

### Task 2: `ProductPicker`, used on the Stock page and the order detail

**Files:**
- Create: `src/components/organisms/ProductPicker.tsx`
- Modify: `src/pages/Stock.tsx`
- Modify: `src/pages/OrderDetail.tsx`

**Interfaces:**
- Consumes: `fetchProducts`, `ProductQuery`, `Product`.
- Produces: `ProductPicker(props: { value: Product | null; onChange: (product: Product | null) => void; categoryUid?: string; label?: string; placeholder?: string; sx?: SxProps<Theme> })`

- [ ] **Step 1: Build `ProductPicker`** on MUI `Autocomplete`:
  - **State:** controlled `open` and `inputValue`. The search term is `inputValue`, except that when it equals `value?.name` it is `''`. Debounce it with `useDebouncedValue`.
  - **Fetching:** while `open`, call `fetchProducts({ search, categoryUid, pageSize: 20 })` from an effect on `[open, debouncedSearch, categoryUid, fetchProducts]`, with an `ignore` flag. When closed, fetch nothing.
  - **Autocomplete props:** `filterOptions={(x) => x}` (the server filters), `loading` while a request is in flight, `isOptionEqualToValue` by `uid`, `getOptionLabel` by `name`.
  - **Errors:** log a fetch error with `console.error` and show no options. Pages keep their own error handling.
- [ ] **Step 2: Use it on the Stock page.** Replace the Stock page's product `Autocomplete` with `<ProductPicker value={productFilter} categoryUid={categoryFilter || undefined} label="Product" placeholder="All products" … />`.
  - Keep the existing `onChange` (`setProductFilter`, `resetPage`) and the category change that drops a product from another category.
  - Remove `products` and the `productOptions` memo.
- [ ] **Step 3: Use it on the order detail.** Replace the order detail's "add item" `Autocomplete` with `<ProductPicker value={newProduct} onChange={setNewProduct} label="Product" sx={{ minWidth: 320 }} />`, and remove `products` from that page.
- [ ] **Step 4: Verify.**
  - Run `npm run lint && npm run build`. Expected: both exit 0.
  - With the API from its plan running, `npm run dev`:
    - Opening the Stock page sends no `/api/products` request.
    - Opening the picker sends one with `pageSize=20`.
    - Typing "ham" sends one more after the pause.
    - With a category chosen, the request carries `categoryUid`.
    - After picking a product, reopening the picker lists products, not just that one.
    - On an order, adding an item through the picker works.
- [ ] **Step 5: Commit:** `git commit -m "Search products as you type in the stock filter and order items"`

### Task 3: Products page paged on the server

**Files:**
- Modify: `src/hooks/usePagination.ts`
- Modify: `src/pages/Products.tsx`

**Interfaces:**
- Consumes: `fetchProducts`.
- Produces: `useResetPageOnChange(key: unknown, resetPage: () => void): void` in `src/hooks/usePagination.ts`. It calls `resetPage()` *during render* when `key` differs from the previous render's, tracking the last key in `useState`. The page reset and the new key then reach the fetch effect in the same commit, so one request goes out. Task 6 uses it too.

- [ ] **Step 1: Add `useResetPageOnChange`** with a one-line comment on why it runs during render.
- [ ] **Step 2: Rewrite the Products page's data flow** on the Stock page's pattern:
  - `usePagination()` (server-side), plus `result: ProductPage`, `loading`, `error` and `reloadKey`.
  - The fetch effect depends on `[fetchProducts, debouncedSearch, categoryFilter, page, rowsPerPage, reloadKey]` and sends `{ search: debouncedSearch.trim() || undefined, categoryUid: categoryFilter || undefined, pageNumber: page + 1, pageSize: rowsPerPage }`.
  - When a page comes back empty with `page > 0`, it calls `setPage(page - 1)`.
  - Search `onChange` only sets `search`. Call `useResetPageOnChange(debouncedSearch, resetPage)`. The category filter still calls `resetPage()` directly.
  - Show `LinearProgress` while loading and an error `Alert` on failure, as the Stock page does. `TablePaginationBar` gets `count={result.totalCount}`.
  - After `addProduct`, `updateProduct` or a successful `deleteProduct`, bump `reloadKey`. `ProductFormDialog`'s `onSubmit` awaits the write, then bumps it.
  - Remove `useClientPagination` from this page. Warehouses still uses it.
- [ ] **Step 3: Verify.**
  - Run `npm run lint && npm run build`. Expected: both exit 0.
  - Manual checks:
    - Each search, category change or page change sends one `/api/products` request.
    - Typing a search while on page 2 sends a single request with `pageNumber=1`.
    - Adding, editing and deleting each refresh the current page.
    - Deleting the only product on the last page shows the previous page.
- [ ] **Step 4: Commit:** `git commit -m "Page the products list on the server"`

### Task 4: Dashboard counts and Item card name

**Files:**
- Modify: `src/pages/Dashboard.tsx`
- Modify: `src/pages/ItemCard.tsx`

- [ ] **Step 1: Dashboard.**
  - Add `fetchProducts({ pageSize: 1 })` and `fetchProducts({ maxStockQuantity: LOW_STOCK_THRESHOLD, pageSize: 1 })` to the existing `Promise.all`.
  - Keep `productCount` and `lowStockCount` as `number | null` state, shown as `'-'` until loaded, like `pendingOrdersCount`.
  - Remove `products`, the `useMemo` and the `getStockLevel` import.
- [ ] **Step 2: Item card.** Set `productName = result?.productName ?? ''` and remove `products` from the page.
- [ ] **Step 3: Verify.**
  - Run `npm run lint && npm run build`. Expected: both exit 0.
  - The dashboard's "Total products" equals the Products page's total, and "Needs attention" is the number of products at 10 or below.
- [ ] **Step 4: Commit:** `git commit -m "Count products on the server for the dashboard"`

### Task 5: Stop loading products at startup

**Files:**
- Modify: `src/context/InventoryDataContext.tsx`

- [ ] **Step 1: Remove products from the context.**
  - Remove the `products` state, `refreshProducts` with its mount effect, and `refreshProductsQuietly`. Remove `products` and `refreshProducts` from `InventoryDataContextValue`, the memoized value and its dependency list.
  - `addProduct`, `updateProduct` and `deleteProduct` only call the API and throw `apiError` on failure; no local state.
  - `adjustStock` and `changeOrderStatus` no longer reload anything.
  - Update the header comment: categories and warehouses load once; products, stocks and orders are paged on the server.
- [ ] **Step 2: Verify.**
  - Run `npm run lint && npm run build`. Expected: both exit 0, and `grep -rn "refreshProducts\|products: Product\[\]" src/context` finds nothing.
  - A fresh app load sends `/api/users/me`, then `/api/categories` and `/api/warehouses`, and no `/api/products` unless the page asks for it.
- [ ] **Step 3: Commit:** `git commit -m "Stop loading every product at startup"`

### Task 6: Users search sends one request

**Files:**
- Modify: `src/pages/Users.tsx`

**Interfaces:**
- Consumes: `useResetPageOnChange` from Task 3.

- [ ] **Step 1: Move the page reset.** The search `onChange` only sets `search`; add `useResetPageOnChange(debouncedSearch, resetPage)`. `newOnly` still calls `resetPage()` directly.
- [ ] **Step 2: Verify.**
  - Run `npm run lint && npm run build`. Expected: both exit 0.
  - On page 2, typing a search sends one `/api/users` request with `pageNumber=1`.
- [ ] **Step 3: Commit:** `git commit -m "Send one request when searching users from a later page"`
