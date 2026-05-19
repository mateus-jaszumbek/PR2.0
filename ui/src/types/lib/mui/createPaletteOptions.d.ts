import * as createPalette from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface PaletteOptions {
    infoLight?: {
      main: string;
      dark: string;
      light: string;
    };
    successLight?: {
      main: string;
      dark: string;
      light: string;
    };
  }
}

export { createPalette };
