import { useOutletContext } from 'react-router-dom';

// What the Orders list hands the order panel it shows (a child route in its <Outlet>).
export interface OrderPanelContext {
  // The list refreshes after the panel completes or cancels an order.
  onOrderChanged: () => void;
  // The browser tab names the open order; null hands the title back to the list.
  onTitle: (title: string | null) => void;
}

export function useOrderPanelContext() {
  return useOutletContext<OrderPanelContext>();
}

// Router state on links from the list, so closing the panel can step back in history
// instead of adding an entry, while the list's filters are still the ones it opened from.
export interface OrderLinkState {
  fromList: true;
  search: string;
}

export function isOrderLinkState(state: unknown): state is OrderLinkState {
  return typeof state === 'object' && state !== null && (state as OrderLinkState).fromList === true;
}

// Router state on the way to an order's full page: the list's filters, so "Back to orders"
// returns to the list as it was left.
export interface OrderFullPageState {
  listSearch: string;
}

export function listSearchOf(state: unknown): string {
  const search = typeof state === 'object' && state !== null ? (state as Partial<OrderFullPageState>).listSearch : undefined;
  return typeof search === 'string' ? search : '';
}
