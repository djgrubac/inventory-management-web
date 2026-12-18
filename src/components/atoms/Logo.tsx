import Box from '@mui/material/Box';
import type { Theme } from '@mui/material/styles';
import logoLight from '../../assets/logo-mark.png';
import logoDark from '../../assets/logo-mark-dark.png';

// The mark's own proportions (422 × 295 px).
const ASPECT = 422 / 295;

interface LogoProps {
  // Height in px; the width follows.
  height?: number;
  // Empty when the product name is written next to the logo, so it isn't read out twice.
  alt?: string;
}

// The forklift-and-warehouses mark. Its navy is too dark to see on a dark background, so dark
// mode swaps in a copy with the navy in the dark theme's light blue; the orange stays.
export function Logo({ height = 28, alt = '' }: LogoProps) {
  const size = { height, width: Math.round(height * ASPECT), flexShrink: 0 };
  // One box around both copies, so a parent's spacing treats the logo as one item.
  return (
    <Box sx={{ display: 'flex', flexShrink: 0 }}>
      <Box
        component="img"
        src={logoLight}
        alt={alt}
        sx={(theme: Theme) => ({ ...size, display: 'block', ...theme.applyStyles('dark', { display: 'none' }) })}
      />
      <Box
        component="img"
        src={logoDark}
        alt={alt}
        sx={(theme: Theme) => ({ ...size, display: 'none', ...theme.applyStyles('dark', { display: 'block' }) })}
      />
    </Box>
  );
}
