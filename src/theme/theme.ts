import { createTheme, type ColorSystemOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  // A grey for badges that mark a category or a closed state, not something to act on.
  interface Palette {
    neutral: Palette['primary'];
  }
  interface PaletteOptions {
    neutral?: PaletteOptions['primary'];
  }
  // A step below the surface: table header rows.
  interface TypeBackground {
    sunken: string;
  }
}

// Colours are the Racking design system's, light and dark. Each `light` is the tint a
// badge sits on and each `dark` the text colour that reads on it at 4.5:1 or better,
// in both schemes; in dark mode those tints are dark and those texts light.
const lightPalette: ColorSystemOptions['palette'] = {
  primary: { main: '#1e4d8c', dark: '#163c6e', light: '#e8eef7', contrastText: '#ffffff' },
  error: { main: '#c0321e', dark: '#9e2a16', light: '#fbe8e5', contrastText: '#ffffff' },
  warning: { main: '#e06a00', dark: '#8a4000', light: '#fdeedd', contrastText: '#1a1e1c' },
  success: { main: '#2a7a4b', dark: '#1f6139', light: '#e3f1e8', contrastText: '#ffffff' },
  info: { main: '#1e4d8c', dark: '#163c6e', light: '#e8eef7', contrastText: '#ffffff' },
  neutral: { main: '#575f5b', dark: '#1a1e1c', light: '#eceeeb', contrastText: '#ffffff' },
  text: { primary: '#1a1e1c', secondary: '#575f5b', disabled: '#8d9490' },
  background: { default: '#f2f3f1', paper: '#ffffff', sunken: '#f6f7f5' },
  divider: '#dde0dc',
};

// Never pure black: #101315 is easier on the eyes and keeps borders visible. The primary
// blue is light here, so text on it is dark (contrastText), never literal white.
const darkPalette: ColorSystemOptions['palette'] = {
  primary: { main: '#8fb5ec', dark: '#adc9f2', light: '#1c2a3d', contrastText: '#0b1626' },
  error: { main: '#f07a69', dark: '#f49a8d', light: '#3a1b17', contrastText: '#1f0906' },
  warning: { main: '#f2933d', dark: '#f6b47a', light: '#37240f', contrastText: '#101315' },
  success: { main: '#6cc792', dark: '#8fd6ac', light: '#15301f', contrastText: '#101315' },
  info: { main: '#8fb5ec', dark: '#adc9f2', light: '#1c2a3d', contrastText: '#0b1626' },
  neutral: { main: '#a2aba7', dark: '#e7ebe9', light: '#262c30', contrastText: '#101315' },
  text: { primary: '#e7ebe9', secondary: '#a2aba7', disabled: '#69726f' },
  background: { default: '#101315', paper: '#181c1f', sunken: '#14181a' },
  divider: '#2b3236',
};

export const theme = createTheme({
  // CSS variables, switched by a "light" or "dark" class on <html>: index.html sets the class
  // before React starts, so a dark page never flashes white.
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: lightPalette },
    dark: { palette: darkPalette },
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    // Roboto is never loaded, so say what we get: the system font on every computer.
    fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  components: {
    // Cards are told apart by their 1px border in both schemes, not by MUI's dark-mode
    // white overlay.
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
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
          color: theme.vars.palette.text.secondary,
          '&.Mui-selected, &.Mui-selected:hover': {
            color: theme.vars.palette.primary.main,
            backgroundColor: theme.vars.palette.primary.light,
          },
        }),
        sizeSmall: { height: 32, paddingInline: 12 },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&:focus-visible': { outline: `2px solid ${theme.vars.palette.primary.main}`, outlineOffset: 2, borderRadius: 2 },
        }),
      },
    },
    // 40px rows: about twice as many on screen as MUI's default size.
    MuiTable: {
      defaultProps: { size: 'small' },
    },
    // A selected row (the order open in the panel) gets the primary tint, not MUI's faint blue.
    MuiTableRow: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: theme.vars.palette.primary.light },
        }),
      },
    },
    MuiTableCell: {
      styleOverrides: {
        // A light grid, like a spreadsheet: column lines in the same quiet colour as the
        // row lines keep the eye in its column across a wide row.
        root: ({ theme }) => ({
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          borderRight: `1px solid ${theme.vars.palette.divider}`,
          '&:last-of-type': { borderRight: 0 },
        }),
        head: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.sunken,
        }),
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
