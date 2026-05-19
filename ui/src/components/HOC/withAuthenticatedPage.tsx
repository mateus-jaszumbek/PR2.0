'use client';

import { ComponentType, useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';
import { parseCookies } from 'nookies';

import { useAuth } from '@/contexts/AuthContext';
import { isAllowedNextURL } from '@/utils';
import { ROUTES } from '@/utils/constants';
import { Box, CircularProgress } from '@mui/material';

function withAuthenticatedPage<T extends object>(
  WrappedComponent: ComponentType<T>,
) {
  return function AuthenticatedGuardedComponent(props: T) {
    const router = useRouter();
    const cookies = parseCookies();
    const { user } = useAuth();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
      if (!cookies['portalderepasse.token']) {
        const asPath = window.location.href.split(window.location.origin)[1];
        let href = ROUTES.login;

        if (isAllowedNextURL(asPath)) {
          const searchParams = new URLSearchParams({ next_url: asPath });
          href += `?${searchParams}`;
        }

        router.replace(href);
      } else {
        setIsLoading(false);
      }

      return () => setIsLoading(false);
    }, [cookies, router]);

    if (isLoading || !user) {
      return (
        <Box sx={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
          <CircularProgress size={80} />
        </Box>
      );
    }

    return <WrappedComponent {...props} />;
  };
}

export default withAuthenticatedPage;
