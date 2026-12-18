import type { ReactNode } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Logo } from '../atoms/Logo';
import { APP_NAME } from '../../lib/appName';

// Renders the app only for logged-in users, so every API call has an Auth0
// token to send. Everyone else sees a login screen.
export function AuthGate({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, error, loginWithRedirect } = useAuth0();

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 12 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isAuthenticated) return <>{children}</>;

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 12, px: 2 }}>
      <Paper variant="outlined" sx={{ p: 4, width: '100%', maxWidth: 360 }}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Logo height={64} />
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700, letterSpacing: '0.02em' }}>
            {APP_NAME}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Log in to manage products, stock and orders.
          </Typography>
          {error && (
            <Alert severity="error" sx={{ width: '100%', overflowWrap: 'anywhere', textAlign: 'left' }}>
              {error.message}
            </Alert>
          )}
          <Button variant="contained" fullWidth onClick={() => loginWithRedirect()}>
            Log in
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
