import { useState, type ElementType } from 'react';
import { NavLink } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import MenuIcon from '@mui/icons-material/Menu';
import KeyboardDoubleArrowLeftIcon from '@mui/icons-material/KeyboardDoubleArrowLeft';
import KeyboardDoubleArrowRightIcon from '@mui/icons-material/KeyboardDoubleArrowRight';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import ShelvesIcon from '@mui/icons-material/Shelves';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { DashboardIcon } from '../icons/DashboardIcon';
import { Logo } from '../atoms/Logo';
import { APP_NAME } from '../../lib/appName';
import { SIDEBAR_BREAKPOINT, motion } from '../../theme/layout';
import { AccountMenu } from './AccountMenu';

const EXPANDED_WIDTH = 240;
const COLLAPSED_WIDTH = 64;
const PHONE_DRAWER_WIDTH = 280;
const STORAGE_KEY = 'sidebar.collapsed';

interface NavItem {
  to: string;
  label: string;
  // Every page has its own icon: collapsed, the icons are the only labels.
  Icon: ElementType;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/warehouses', label: 'Warehouses', Icon: WarehouseOutlinedIcon },
  { to: '/stock', label: 'Stock', Icon: ShelvesIcon },
  { to: '/products', label: 'Products', Icon: CategoryOutlinedIcon },
  { to: '/orders', label: 'Orders', Icon: LocalShippingOutlinedIcon },
];
// Users is only for Administrators and Managers.
const USERS_ITEM: NavItem = { to: '/users', label: 'Users', Icon: GroupOutlinedIcon };

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

// Sidebar rows: 40px tall (48px on a phone), the 20px icon centred in the 64px collapsed width.
const rowSx = (tall: boolean) => ({
  height: tall ? 48 : 40,
  px: '22px',
  gap: 1.5,
  // The same ring as every other link, not just a faint fill.
  '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
});

// The name fades out as the sidebar collapses, leaving the icon.
const labelSx = (collapsed: boolean) => ({ fontSize: 14, fontWeight: 500, opacity: collapsed ? 0 : 1, ...motion('opacity') });

// The logo is 40px wide at 28px tall: centred in the 64px collapsed sidebar, 12px in.
const LOGO_HEIGHT = 28;
const LOGO_INSET = '12px';

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Logo height={LOGO_HEIGHT} />
      <Typography noWrap sx={{ fontSize: 18, fontWeight: 700, letterSpacing: '0.02em', opacity: collapsed ? 0 : 1, ...motion('opacity') }}>
        {APP_NAME}
      </Typography>
    </Stack>
  );
}

function SidebarLink({ item, collapsed, tall, onNavigate }: { item: NavItem; collapsed: boolean; tall: boolean; onNavigate?: () => void }) {
  const { to, label, Icon } = item;
  return (
    // Collapsed, the page name shows on hover and on keyboard focus, and stays the link's name.
    <Tooltip title={collapsed ? label : ''} placement="right">
      <ListItemButton
        component={NavLink}
        to={to}
        end={to === '/'}
        onClick={onNavigate}
        aria-label={collapsed ? label : undefined}
        sx={{
          ...rowSx(tall),
          position: 'relative',
          color: 'text.primary',
          '&.active': {
            color: 'primary.main',
            bgcolor: 'primary.light',
            '&::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, bgcolor: 'primary.main' },
          },
          '&.active:hover': { bgcolor: 'primary.light' },
        }}
      >
        <Icon sx={{ fontSize: 20, flexShrink: 0 }} />
        <Typography noWrap sx={labelSx(collapsed)}>
          {label}
        </Typography>
      </ListItemButton>
    </Tooltip>
  );
}

interface SidebarContentProps {
  collapsed: boolean;
  // Desktop only: the collapse/expand button.
  onToggle?: () => void;
  // Phone only: close the drawer once a page is chosen.
  onNavigate?: () => void;
  // Phones get 48px rows and keep the account in the top bar.
  phone?: boolean;
}

// Collapse/expand, just above the account: the same place in both states, so the pointer
// doesn't have to chase it.
function CollapseToggle({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const Icon = collapsed ? KeyboardDoubleArrowRightIcon : KeyboardDoubleArrowLeftIcon;
  return (
    <Tooltip title={collapsed ? label : ''} placement="right">
      <ListItemButton aria-label={label} aria-expanded={!collapsed} onClick={onToggle} sx={{ ...rowSx(false), flexGrow: 0, color: 'text.secondary' }}>
        <Icon sx={{ fontSize: 20, flexShrink: 0 }} />
        <Typography noWrap sx={labelSx(collapsed)}>
          Collapse
        </Typography>
      </ListItemButton>
    </Tooltip>
  );
}

function SidebarContent({ collapsed, onToggle, onNavigate, phone = false }: SidebarContentProps) {
  const { canManageUsers } = useCurrentUser();
  const items = canManageUsers ? [...NAV_ITEMS, USERS_ITEM] : NAV_ITEMS;

  return (
    <Stack sx={{ height: '100%' }}>
      {/* The logo stays in place when collapsed, centred in the 64px width. */}
      <Stack direction="row" sx={{ alignItems: 'center', height: 56, flexShrink: 0, pl: LOGO_INSET, pr: 2 }}>
        <Brand collapsed={collapsed} />
      </Stack>
      <List sx={{ flex: 1, py: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        {items.map((item) => (
          <ListItem key={item.to} disablePadding sx={{ display: 'block' }}>
            <SidebarLink item={item} collapsed={collapsed} tall={phone} onNavigate={onNavigate} />
          </ListItem>
        ))}
      </List>
      {onToggle && (
        <Box sx={{ py: 1, flexShrink: 0 }}>
          <CollapseToggle collapsed={collapsed} onToggle={onToggle} />
        </Box>
      )}
      {!phone && (
        <>
          <Divider />
          <AccountMenu variant="sidebar" collapsed={collapsed} />
        </>
      )}
    </Stack>
  );
}

// The app's navigation: a sidebar on the left that collapses to icons (the choice is
// remembered), or, on a phone, a top bar whose menu button slides the sidebar in.
export function AppSidebar() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up(SIDEBAR_BREAKPOINT), { noSsr: true });
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [phoneOpen, setPhoneOpen] = useState(false);

  const toggle = () => {
    setCollapsed((value) => {
      try {
        localStorage.setItem(STORAGE_KEY, value ? '0' : '1');
      } catch {
        // Storage blocked: the choice lasts until the page reloads.
      }
      return !value;
    });
  };

  if (wide) {
    const width = collapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
    return (
      <Box component="nav" aria-label="Main" sx={{ width, flexShrink: 0, ...motion('width') }}>
        <Drawer
          variant="permanent"
          slotProps={{ paper: { sx: { width, overflowX: 'hidden', bgcolor: 'background.paper', ...motion('width') } } }}
        >
          <SidebarContent collapsed={collapsed} onToggle={toggle} />
        </Drawer>
      </Box>
    );
  }

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'background.paper', color: 'text.primary', borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar disableGutters sx={{ minHeight: '56px !important', px: 0.5, gap: 0.5 }}>
          <IconButton aria-label="Open menu" aria-expanded={phoneOpen} onClick={() => setPhoneOpen(true)} sx={{ width: 44, height: 44 }}>
            <MenuIcon />
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Brand />
          </Box>
          <AccountMenu variant="avatar" />
        </Toolbar>
      </AppBar>
      <Drawer open={phoneOpen} onClose={() => setPhoneOpen(false)} slotProps={{ paper: { sx: { width: PHONE_DRAWER_WIDTH } } }}>
        <Box component="nav" aria-label="Main" sx={{ height: '100%' }}>
          <SidebarContent collapsed={false} phone onNavigate={() => setPhoneOpen(false)} />
        </Box>
      </Drawer>
    </>
  );
}
