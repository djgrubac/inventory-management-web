// Layout sizes shared by the sidebar, the pages and the order panel.

// Below this the sidebar becomes a top bar with a menu button, and the order panel fills the screen.
export const SIDEBAR_BREAKPOINT = 720;

export const ORDER_PANEL_WIDTH = 560;
// From this width the order list moves aside for the panel and stays clickable; below it the
// panel covers the list.
export const ORDER_PANEL_BESIDE_LIST = 1200;

// 180ms ease-out; none at all when the system asks for reduced motion.
export function motion(property: string) {
  return {
    transition: `${property} 180ms ease-out`,
    '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
  };
}
