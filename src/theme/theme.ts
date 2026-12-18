import { createTheme } from '@mui/material/styles';

// A grey for badges that mark a category or a closed state, not something to act on.
declare module '@mui/material/styles' {
  interface Palette {
    neutral: Palette['primary'];
  }
  interface PaletteOptions {
    neutral?: PaletteOptions['primary'];
  }
}

// Colours are the Racking design system's light values. Each `light` is the tint a
// badge sits on and each `dark` the text colour that reads on it at 4.5:1 or better.
export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1e4d8c', dark: '#163c6e', light: '#e8eef7', contrastText: '#ffffff' },
    error: { main: '#c0321e', dark: '#9e2a16', light: '#fbe8e5', contrastText: '#ffffff' },
    warning: { main: '#e06a00', dark: '#8a4000', light: '#fdeedd', contrastText: '#1a1e1c' },
    success: { main: '#2a7a4b', dark: '#1f6139', light: '#e3f1e8', contrastText: '#ffffff' },
    info: { main: '#1e4d8c', dark: '#163c6e', light: '#e8eef7', contrastText: '#ffffff' },
    neutral: { main: '#575f5b', dark: '#1a1e1c', light: '#eceeeb', contrastText: '#ffffff' },
    text: { primary: '#1a1e1c', secondary: '#575f5b', disabled: '#8d9490' },
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    // Roboto is never loaded, so say what we get: the system font on every computer.
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } },
    },
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none' } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: 'none',
          fontWeight: 600,
          color: theme.palette.text.secondary,
          '&.Mui-selected, &.Mui-selected:hover': { color: theme.palette.primary.main, backgroundColor: theme.palette.primary.light },
        }),
        sizeSmall: { height: 32, paddingInline: 12 },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 2, borderRadius: 2 },
        }),
      },
    },
    // 40px rows: about twice as many on screen as MUI's default size.
    MuiTable: {
      defaultProps: { size: 'small' },
    },
    MuiTableCell: {
      styleOverrides: {
        sizeSmall: {
          padding: '10px 12px',
          // Row actions overlap the cell padding instead of making the row taller.
          '& .MuiIconButton-sizeSmall': { marginBlock: -5, verticalAlign: 'top' },
        },
        // Numbers are right-aligned; digits of equal width line them up by place.
        alignRight: { fontVariantNumeric: 'tabular-nums' },
      },
    },
  },
});
