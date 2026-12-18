import { useState, type MouseEvent } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import ListSubheader from '@mui/material/ListSubheader';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import { useColorScheme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import { useCurrentUser } from '../../context/CurrentUserContext';
import { displayName, initials } from '../../lib/userLabels';

const MODES = [
  { value: 'light', label: 'Light', Icon: LightModeOutlinedIcon },
  { value: 'dark', label: 'Dark', Icon: DarkModeOutlinedIcon },
  { value: 'system', label: 'System', Icon: SettingsBrightnessOutlinedIcon },
] as const;

interface AccountMenuProps {
  // sidebar: avatar, name and role, the menu opening to the right (the name and role fade
  // out when the sidebar is collapsed). avatar: the avatar alone, for the phone top bar.
  variant: 'sidebar' | 'avatar';
  collapsed?: boolean;
}

// Who is signed in, the light/dark choice, and Log out, behind one button.
export function AccountMenu({ variant, collapsed = false }: AccountMenuProps) {
  const { user: auth0User, logout } = useAuth0();
  const { user: me } = useCurrentUser();
  const { mode, setMode } = useColorScheme();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const email = me?.email ?? auth0User?.email ?? '';
  const name = me ? displayName(me) : email;
  const open = Boolean(anchor);

  const avatar = (
    <Avatar sx={{ width: 32, height: 32, fontSize: 13, fontWeight: 600, bgcolor: 'primary.light', color: 'primary.main' }}>
      {initials(name)}
    </Avatar>
  );

  return (
    <>
      <ButtonBase
        aria-label={`Account: ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
        sx={
          variant === 'avatar'
            ? { width: 44, height: 44, borderRadius: '50%' }
            : {
                width: '100%',
                justifyContent: 'flex-start',
                gap: 1.5,
                px: 2,
                py: 1.5,
                textAlign: 'left',
                '&:hover': { bgcolor: 'action.hover' },
                '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: -2 },
              }
        }
      >
        {avatar}
        {variant === 'sidebar' && (
          <Box sx={{ minWidth: 0, opacity: collapsed ? 0 : 1, transition: 'opacity 180ms ease-out' }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
              {name}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {me?.role}
            </Typography>
          </Box>
        )}
      </ButtonBase>

      <Menu
        anchorEl={anchor}
        open={open}
        onClose={() => setAnchor(null)}
        variant="menu"
        anchorOrigin={variant === 'sidebar' ? { vertical: 'top', horizontal: 'right' } : { vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={variant === 'sidebar' ? { vertical: 'bottom', horizontal: 'left' } : { vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 240 } } }}
      >
        <Box sx={{ px: 2, pt: 1, pb: 1.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {email}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {me?.role}
          </Typography>
        </Box>
        <Divider />
        <ListSubheader sx={{ lineHeight: '32px', bgcolor: 'transparent' }}>Theme</ListSubheader>
        {MODES.map(({ value, label, Icon }) => (
          // Radio items: one is always chosen, and screen readers say which.
          <MenuItem key={value} role="menuitemradio" aria-checked={mode === value} onClick={() => setMode(value)}>
            <ListItemIcon>
              <Icon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{label}</ListItemText>
            {mode === value && <CheckIcon fontSize="small" color="primary" sx={{ ml: 2 }} />}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Log out</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
