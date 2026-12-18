import { useState } from 'react';

// 25 rows fill a laptop screen at the 40px row height.
export function usePagination(initialRowsPerPage = 25) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPageState] = useState(initialRowsPerPage);

  const setRowsPerPage = (value: number) => {
    setRowsPerPageState(value);
    setPage(0);
  };

  return { page, rowsPerPage, setPage, setRowsPerPage, resetPage: () => setPage(0) };
}

// Goes back to the first page when `key` changes (a debounced search, say). It runs
// during render, not in an effect, so the new key and page 0 reach the fetch effect
// together: one request instead of one for the old page and one for the first.
export function useResetPageOnChange(key: unknown, resetPage: () => void) {
  const [lastKey, setLastKey] = useState(key);
  if (!Object.is(lastKey, key)) {
    setLastKey(key);
    resetPage();
  }
}

// For lists that are already fully loaded in memory. The page is clamped so
// deleting the last row of the last page doesn't leave an empty, out-of-range page.
export function useClientPagination<T>(items: T[], initialRowsPerPage = 25) {
  const pagination = usePagination(initialRowsPerPage);
  const lastPage = Math.max(0, Math.ceil(items.length / pagination.rowsPerPage) - 1);
  const page = Math.min(pagination.page, lastPage);
  const pageItems = items.slice(page * pagination.rowsPerPage, (page + 1) * pagination.rowsPerPage);

  return { ...pagination, page, pageItems };
}
