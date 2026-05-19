'use client';
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import Loading from '@/components/Loading';

type LoadingCallback = boolean | ((prev: boolean) => boolean);
type LoadingOptions = { overlayScreen?: boolean };

interface ILoadingContext {
  isLoading: boolean;
  setIsLoading: (callback: LoadingCallback, options?: LoadingOptions) => void;
}

const LoadingContext = createContext({} as ILoadingContext);
LoadingContext.displayName = 'LoadingContext';

interface ILoadingProviderProps {
  children: ReactNode;
}

export const LoadingProvider = ({ children }: ILoadingProviderProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const overlayScreen = useRef(false);

  function setIsLoadingWithOverlay(
    callback: LoadingCallback,
    options: LoadingOptions = {},
  ) {
    if (!!options.overlayScreen) {
      const activeElement = document.activeElement as HTMLElement;
      if (activeElement) activeElement.blur();

      overlayScreen.current = true;
    }
    setIsLoading(callback);
  }

  useEffect(() => {
    if (!isLoading && overlayScreen.current) {
      overlayScreen.current = false;
    }
  }, [isLoading]);

  return (
    <LoadingContext.Provider
      value={{ isLoading, setIsLoading: setIsLoadingWithOverlay }}
    >
      <Loading overlayScreen={overlayScreen.current} isLoading={isLoading} />
      {children}
    </LoadingContext.Provider>
  );
};

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }

  return { ...context };
};
