import { useState, type ReactNode } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import CloudOffOutlinedIcon from '@mui/icons-material/CloudOffOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { useCurrentUser } from '../../context/CurrentUserContext';

// Renders the app only once the API has given this user a role. Someone who
// just signed up sees "Waiting for access" until an Administrator or Manager
// gives them one on the Users page.
export function AccessGate({ children }: { children: ReactNode }) {
  const { user, loading, error, unreachable, refresh } = useCurrentUser();
  const { logout } = useAuth0();
  const [checked, setChecked] = useState(false);

  if (!user && loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (user?.role) return <>{children}</>;

  const checkAgain = async () => {
    await refresh();
    setChecked(true);
  };

  const logOutButton = (
    <Button fullWidth onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
      Log out
    </Button>
  );

  // No account loaded: say whose side the problem is on and what to do; the browser's own
  // message ("Failed to fetch") is only a detail for whoever has to fix it.
  if (!user) {
    const Icon = unreachable ? CloudOffOutlinedIcon : ErrorOutlineOutlinedIcon;
    return (
      <GateCard>
        <Icon color="error" fontSize="large" />
        <Typography variant="h6" component="h1">
          {unreachable ? "Can't reach the inventory server" : "Couldn't load your account"}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {unreachable ? 'Check your internet connection, then try again.' : 'Try again in a moment.'} If it keeps
          happening, tell your administrator.
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          Details: {error ?? 'Could not load your account.'}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ width: '100%' }}>
          <Button variant="contained" fullWidth onClick={checkAgain} disabled={loading}>
            {loading ? 'Trying…' : 'Try again'}
          </Button>
          {logOutButton}
        </Stack>
      </GateCard>
    );
  }

  return (
    <GateCard>
      <HourglassEmptyIcon color="primary" fontSize="large" />
      <Typography variant="h6" component="h1">
        Waiting for access
      </Typography>
      <Typography variant="body2" color="text.secondary">
        You're signed in as <strong>{user.email}</strong>. An administrator or manager needs to give you a role and
        warehouses. You'll get an email when that's done.
      </Typography>
      {checked && !loading && !error && (
        <Typography variant="body2" color="text.secondary">
          No access yet.
        </Typography>
      )}
      {error && (
        <Alert severity="error" sx={{ width: '100%', textAlign: 'left' }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ width: '100%' }}>
        <Button variant="contained" fullWidth onClick={checkAgain} disabled={loading}>
          {loading ? 'Checking…' : 'Check again'}
        </Button>
        {logOutButton}
      </Stack>
    </GateCard>
  );
}

function GateCard({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 12, px: 2 }}>
      <Paper variant="outlined" sx={{ p: 4, width: '100%', maxWidth: 420 }}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          {children}
        </Stack>
      </Paper>
    </Box>
  );
}
