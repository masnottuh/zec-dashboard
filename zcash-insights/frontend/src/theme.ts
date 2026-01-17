import { createTheme } from '@mui/material/styles';

// Zcash brand colors
const zcashYellow = '#F4B728';
const zcashDark = '#1A1A2E';
const zcashBlue = '#16213E';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: zcashYellow,
      light: '#FFD54F',
      dark: '#C49000',
      contrastText: '#000000',
    },
    secondary: {
      main: '#90CAF9',
      light: '#E3F2FD',
      dark: '#42A5F5',
    },
    background: {
      default: zcashDark,
      paper: zcashBlue,
    },
    text: {
      primary: '#FFFFFF',
      secondary: 'rgba(255, 255, 255, 0.7)',
    },
    success: {
      main: '#4CAF50',
    },
    error: {
      main: '#F44336',
    },
    warning: {
      main: zcashYellow,
    },
    info: {
      main: '#2196F3',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 700,
    },
    h2: {
      fontWeight: 600,
    },
    h3: {
      fontWeight: 600,
    },
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
    h6: {
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});

export const chartColors = {
  primary: zcashYellow,
  secondary: '#90CAF9',
  success: '#4CAF50',
  error: '#F44336',
  sprout: '#9C27B0',
  sapling: '#2196F3',
  orchard: '#4CAF50',
  transparent: '#FF9800',
  grid: 'rgba(255, 255, 255, 0.1)',
  gridText: 'rgba(255, 255, 255, 0.7)',
};

export default theme;
