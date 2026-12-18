import type { MouseEvent, ReactNode } from 'react';
import { Link as RouterLink, useHref, useNavigate, type To } from 'react-router-dom';
import Link from '@mui/material/Link';
import TableRow, { type TableRowProps } from '@mui/material/TableRow';

interface ClickableRowProps extends Omit<TableRowProps, 'onClick'> {
  // Where a click anywhere on the row goes: the same place as the link inside the row.
  to: To;
  state?: unknown;
  replace?: boolean;
}

// No window features: any feature string can make a browser open a window, not a tab. The page
// is our own, so the new tab keeping a link back to this one is harmless.
function openInNewTab(href: string) {
  window.open(href, '_blank');
}

const INTERACTIVE = 'a, button, input, select, textarea, label, [role="button"], [role="checkbox"]';

// A table row that opens its item wherever it is clicked. Put a RowLink in one cell: it is how
// the keyboard and screen readers get in, and the row itself takes no focus, so there is one
// stop per row. Cmd/Ctrl/Shift-click and middle-click open a new tab, as on a link.
export function ClickableRow({ to, state, replace, sx, children, ...props }: ClickableRowProps) {
  const navigate = useNavigate();
  const href = useHref(to);

  // Clicks on the link or a button in the row are theirs. Dragging to select text, say to
  // copy a total, is not a click on the row.
  const isRowClick = (event: MouseEvent<HTMLTableRowElement>) =>
    !(event.target as HTMLElement).closest(INTERACTIVE) && !window.getSelection()?.toString();

  const handleClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (!isRowClick(event)) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey) openInNewTab(href);
    else navigate(to, { state, replace });
  };

  const handleAuxClick = (event: MouseEvent<HTMLTableRowElement>) => {
    if (event.button === 1 && isRowClick(event)) openInNewTab(href);
  };

  return (
    <TableRow
      hover
      onClick={handleClick}
      onAuxClick={handleAuxClick}
      sx={[
        {
          cursor: 'pointer',
          // Tabbing to the row's link outlines the whole row: the row is what opens.
          '&:has(a:focus-visible)': { outline: 2, outlineStyle: 'solid', outlineColor: 'primary.main', outlineOffset: -2 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    >
      {children}
    </TableRow>
  );
}

interface RowLinkProps {
  to: To;
  state?: unknown;
  replace?: boolean;
  children: ReactNode;
  // Anything else for the <a>, such as data attributes or aria-current.
  [attribute: `data-${string}` | `aria-${string}`]: unknown;
}

// The link inside a ClickableRow. It reads as plain text, since the whole row is what you
// click, but stays a real link: Tab reaches it, Enter opens it, and screen readers announce
// it. Its focus shows as the row's outline.
export function RowLink({ to, state, replace, children, ...attributes }: RowLinkProps) {
  return (
    <Link
      component={RouterLink}
      to={to}
      state={state}
      replace={replace}
      color="inherit"
      underline="none"
      sx={{ '&:focus-visible': { outline: 'none' } }}
      {...attributes}
    >
      {children}
    </Link>
  );
}
