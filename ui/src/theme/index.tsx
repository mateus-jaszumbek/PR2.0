import { createTheme } from '@mui/material';

export const theme = createTheme({
  palette: {
    primary: {
      main: '#2E5C81',
      dark: '#202E39',
      light: '#D7E6F2',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#0F084B',
      dark: '#000025',
      light: '#402E78',
      contrastText: '#FFFFFF',
    },
    error: {
      main: '#E23030',
      dark: '#B40D17',
      light: '#FECBD0',
    },
    success: {
      main: '#019E07',
      dark: '#005D00',
      light: '#C2E6BD',
    },
    successLight: {
      main: '#3CAC6F',
      dark: '#005D00',
      light: '#d8eee2',
    },
    warning: {
      main: '#FCC213',
      dark: '#FB7103',
      light: '#FEECB4',
    },
    info: {
      main: '#1473E6',
      dark: '#1056ac',
      light: '#8ec0fd',
    },
    infoLight: {
      main: '#00A8F3',
      dark: '#0e3d77',
      light: '#CCEEFD',
    },
    text: {
      primary: '#000000',
      secondary: 'rgba(0, 0, 0, 0.5)',
    },
    background: {
      default: '#FAFAFA',
      paper: '#FFFFFF',
    },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: '50px',
          minHeight: '40px',
        },
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: {
          color: '#7F7F7F',
          '&.Mui-checked': {
            color: '#00A8F3',
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          boxShadow: 'none',
          backgroundColor: '#FFFFFF',
          color: '#808080',
          '& .MuiChip-icon': {
            color: '#FFFFFF',
          },
          '&&:hover': {
            backgroundColor: '#00A8F3',
            color: '#FFFFFF',
            '& .MuiChip-icon': {
              color: '#FFFFFF',
            },
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        sx: { boxShadow: 'none' },
      },
    },
    MuiTypography: {
      styleOverrides: {
        root: {
          wordBreak: 'break-word',
        },
        h6: {
          color: '#49454F',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          color: '#808080',
          fontWeight: '400',
          padding: '8px',
          fontSize: '12px',
          backgroundColor: 'white',
          boxShadow: '2px 2px 2px 1px rgba(0, 0, 0, 0.1)',
        },
        arrow: {
          color: 'white',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          '&.Mui-selected': {
            backgroundColor: '#D7E6F2',
            '&:hover': {
              backgroundColor: '#e2f3ff',
            },
          },
        },
      },
    },
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          sx: {
            '& .MuiPaper-root': {
              boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
            },
          },
        },
      },
    },
  },
});
