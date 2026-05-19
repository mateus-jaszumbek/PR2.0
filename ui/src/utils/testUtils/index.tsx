import { ReactNode } from 'react';
import { ToastContainer } from 'react-toastify';

import { AuthProvider } from '@/contexts/AuthContext';
import { LoadingProvider } from '@/contexts/LoadingContext';
import { MUILocalizationProvider } from '@/contexts/MUILocalizationProvider';
import { theme } from '@/theme';
import { ThemeProvider } from '@mui/material';
import {
  render,
  renderHook,
  RenderHookOptions,
  RenderHookResult,
  RenderOptions,
} from '@testing-library/react';

interface MockProvidersWrapperProps {
  children: ReactNode;
}

const MockProvidersWrapper = ({ children }: MockProvidersWrapperProps) => {
  return (
    <LoadingProvider>
      <AuthProvider>
        <MUILocalizationProvider>
          <ThemeProvider theme={theme}>
            <ToastContainer />
            {children}
          </ThemeProvider>
        </MUILocalizationProvider>
      </AuthProvider>
    </LoadingProvider>
  );
};

const customRender = (ui: ReactNode, options?: RenderOptions) => {
  return render(ui, { wrapper: MockProvidersWrapper, ...options });
};

type CustomRenderHookParams<Result, Props> = [
  hook: (props: Props) => Result,
  options?: RenderHookOptions<Props>,
];

const customRenderHook = <Result, Props>(
  ...params: CustomRenderHookParams<Result, Props>
): RenderHookResult<Result, Props> => {
  const [hook, options] = params;
  return renderHook(hook, { wrapper: MockProvidersWrapper, ...options });
};

export * from '@testing-library/react';
export { customRender as render, customRenderHook as renderHook };
