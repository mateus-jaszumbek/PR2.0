'use client';

import React from 'react';
import { I18nextProvider } from 'react-i18next';
import { ToastContainer } from 'react-toastify';

import { AuthProvider } from '@/contexts/AuthContext';
import { LoadingProvider } from '@/contexts/LoadingContext';
import { MUILocalizationProvider } from '@/contexts/MUILocalizationProvider';
import { useChangeI18nLanguage } from '@/hooks/useChangeI18nLanguage';
import i18n from '@/i18n';
import { theme } from '@/theme';
import { ThemeProvider, CssBaseline, Box } from '@mui/material';

const ClientComponent: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  useChangeI18nLanguage(navigator.language);

  return (
    <ProvidersWrapper>
      <Box sx={{ height: '100vh' }}>
        <ToastContainer />
        {children}
      </Box>
    </ProvidersWrapper>
  );
};

function ProvidersWrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <LoadingProvider>
        <AuthProvider>
          <MUILocalizationProvider>
            <ThemeProvider theme={theme}>
              <CssBaseline />
              {children}
            </ThemeProvider>
          </MUILocalizationProvider>
        </AuthProvider>
      </LoadingProvider>
    </I18nextProvider>
  );
}

export default ClientComponent;
