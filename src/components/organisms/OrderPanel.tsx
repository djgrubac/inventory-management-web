import { useCallback, useEffect, useId, useState, type KeyboardEvent } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { OrderStatusBadge } from '../atoms/OrderStatusBadge';
import { OrderFacts } from '../molecules/OrderFacts';
import { OrderLinesTable } from './OrderLinesTable';
import { OrderStatusDialog, type PendingStatusChange } from './OrderStatusDialog';
import { useInventoryData } from '../../context/InventoryDataContext';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { useOrder } from '../../hooks/useOrder';
import { formatDateTime } from '../../lib/dates';
import { isOrderLinkState, useOrderPanelContext, type OrderFullPageState } from '../../lib/orderPanel';
import { isOrderEditable, orderTypeLabel } from '../../lib/orderLabels';
import { ORDER_PANEL_BESIDE_LIST, ORDER_PANEL_WIDTH, SIDEBAR_BREAKPOINT } from '../../theme/layout';
import { OrderStatus } from '../../types/order';

const HEADER_HEIGHT = 56;

// One order beside (or over) the Orders list, at /orders/<id>: its facts, its lines, and
// Complete/Cancel. Adding or removing lines happens on the full page.
export function OrderPanel() {
  const { uid = '' } = useParams<{ uid: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const besideList = useMediaQuery(theme.breakpoints.up(ORDER_PANEL_BESIDE_LIST), { noSsr: true });
  const phone = useMediaQuery(theme.breakpoints.down(SIDEBAR_BREAKPOINT), { noSsr: true });
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true });
  const { onOrderChanged, onTitle } = useOrderPanelContext();
  const { changeOrderStatus } = useInventoryData();
  const { canWriteOrder } = useCurrentUser();
  const { order, loadError, actionError, clearActionError, busy, run } = useOrder(uid, onOrderChanged);
  const [confirming, setConfirming] = useState<PendingStatusChange | null>(null);
  const titleId = useId();

  const title = order ? `${orderTypeLabel(order.type)} order` : 'Order';

  // The browser tab names the open order while the panel shows it.
  useEffect(() => {
    onTitle(order ? `${title} · ${formatDateTime(order.created)}` : null);
  }, [onTitle, order, title]);
  useEffect(() => () => onTitle(null), [onTitle]);

  // Opening an order, or the next one, moves focus to the panel's title. A ref callback, not an
  // effect: the covering drawer renders its content a step after the panel mounts, and focus
  // that is already inside it stops the drawer from moving focus to its own frame. A new uid
  // makes a new callback, so React calls it again for the next order.
  const focusTitle = useCallback(
    (node: HTMLHeadingElement | null) => node?.focus({ preventScroll: true }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-run for each order
    [uid],
  );

  // Back to the list: a step back in history when the list is what opened this order and its
  // filters haven't changed since, so the browser's Back button doesn't reopen it.
  const close = () => {
    const state = location.state;
    if (isOrderLinkState(state) && state.search === location.search) navigate(-1);
    else navigate({ pathname: '/orders', search: location.search }, { replace: true });
  };

  // The temporary drawer closes on Escape itself; the one beside the list needs this.
  // A dialog on top stops its own Escape before it gets here.
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && besideList) close();
  };

  const handleConfirmStatus = async () => {
    if (!confirming) return;
    const status = confirming;
    setConfirming(null);
    await run(() => changeOrderStatus(uid, status));
  };

  const editable = !!order && isOrderEditable(order.status) && canWriteOrder(order);

  const content = (
    <Stack sx={{ height: '100%' }} onKeyDown={handleKeyDown}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', height: HEADER_HEIGHT, flexShrink: 0, pl: 3, pr: 1, borderBottom: 1, borderColor: 'divider' }}
      >
        <Typography
          id={titleId}
          ref={focusTitle}
          tabIndex={-1}
          variant="h6"
          component="h2"
          noWrap
          sx={{ fontWeight: 600, outline: 'none' }}
        >
          {title}
        </Typography>
        {order && <OrderStatusBadge status={order.status} />}
        <Box sx={{ flex: 1 }} />
        <Tooltip title="Open full page">
          <IconButton
            component={RouterLink}
            to={`/orders/${uid}/full`}
            state={{ listSearch: location.search } satisfies OrderFullPageState}
            aria-label="Open full page"
          >
            <OpenInNewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Close">
          <IconButton aria-label="Close order" onClick={close}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2.5 }}>
        {loadError ? (
          <Alert severity="error">{loadError}</Alert>
        ) : order === undefined ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : order === null ? (
          <Typography>Order not found.</Typography>
        ) : (
          <>
            <OrderFacts order={order} sx={{ mb: 2.5 }} />
            {actionError && (
              <Alert severity="error" sx={{ mb: 2 }} onClose={clearActionError}>
                {actionError}
              </Alert>
            )}
            <OrderLinesTable
              order={order}
              emptyMessage={editable ? 'No items yet. Add them on the full page.' : 'No items on this order.'}
            />
          </>
        )}
      </Box>

      {/* The actions stay in view however long the order is. */}
      {editable && (
        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: 'flex-end', flexShrink: 0, px: 3, py: 1.5, borderTop: 1, borderColor: 'divider' }}
        >
          <Button variant="outlined" color="error" disabled={busy} onClick={() => setConfirming(OrderStatus.Cancelled)}>
            Cancel order
          </Button>
          <Button variant="contained" disabled={order.items.length === 0 || busy} onClick={() => setConfirming(OrderStatus.Completed)}>
            Complete order
          </Button>
        </Stack>
      )}

      {order && (
        <OrderStatusDialog order={order} pending={confirming} onCancel={() => setConfirming(null)} onConfirm={handleConfirmStatus} />
      )}
    </Stack>
  );

  const paperSx = { width: phone ? '100%' : ORDER_PANEL_WIDTH, bgcolor: 'background.paper' };
  // Slides in as it opens (the Drawer skips that for a drawer that mounts open), unless the
  // system asks for reduced motion.
  const transition = { appear: !reduceMotion };
  const transitionDuration = reduceMotion ? 0 : undefined;

  if (besideList) {
    // Beside the list: no backdrop, so the list stays clickable and the next order swaps in.
    return (
      <Drawer
        variant="persistent"
        anchor="right"
        open
        transitionDuration={transitionDuration}
        slotProps={{
          transition,
          paper: { component: 'aside', 'aria-labelledby': titleId, sx: { ...paperSx, borderLeft: 1, borderColor: 'divider' } },
        }}
      >
        {content}
      </Drawer>
    );
  }

  // Over the list: a modal with a backdrop and a focus trap; closing it returns focus to the
  // link that opened it.
  return (
    <Drawer
      variant="temporary"
      anchor="right"
      open
      onClose={close}
      transitionDuration={transitionDuration}
      slotProps={{ transition, paper: { role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, sx: paperSx } }}
    >
      {content}
    </Drawer>
  );
}
