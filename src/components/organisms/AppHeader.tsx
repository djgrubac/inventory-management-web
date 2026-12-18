import { useAuth0 } from '@auth0/auth0-react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import { NavLink } from 'react-router-dom';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { StatusBadge } from '../atoms/StatusBadge';

const NAV_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/warehouses', label: 'Warehouses' },
  { to: '/stock', label: 'Stock' },
  { to: '/products', label: 'Products' },
  { to: '/orders', label: 'Orders' },
];

export function AppHeader() {
  const { user, logout } = useAuth0();
  const { user: me, canManageUsers } = useCurrentUser();
  // Users is only for Administrators and Managers.
  const links = canManageUsers ? [...NAV_LINKS, { to: '/users', label: 'Users' }] : NAV_LINKS;

  return (
    <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Toolbar>
        <Inventory2Icon sx={{ mr: 1 }} color="primary" />
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Inventory Management
        </Typography>
        <Stack component="nav" aria-label="Main" direction="row" spacing={1}>
          {links.map((link) => (
            <Button
              key={link.to}
              component={NavLink}
              to={link.to}
              end={link.to === '/'}
              color="inherit"
              sx={{
                fontWeight: 500,
                '&.active': { color: 'primary.main', bgcolor: 'primary.light', fontWeight: 600 },
              }}
            >
              {link.label}
            </Button>
          ))}
        </Stack>
        <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
        <Typography variant="body2" color="text.secondary" sx={{ mr: 1 }}>
          {user?.email}
        </Typography>
        {me?.role && (
          <Box component="span" sx={{ mr: 1 }}>
            <StatusBadge label={me.role} tone="neutral" />
          </Box>
        )}
        <Button color="inherit" onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
          Log out
        </Button>
      </Toolbar>
    </AppBar>
  );
}
