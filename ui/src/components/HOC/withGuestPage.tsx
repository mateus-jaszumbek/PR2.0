'use client';

import { ComponentType, useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';
import { parseCookies } from 'nookies';

import { ROUTES } from '@/utils/constants';
import { Box, CircularProgress } from '@mui/material';

function withGuestPage<T extends object>(WrappedComponent: ComponentType<T>) {
  return function GuestGuardedComponent(props: T) {
    const router = useRouter();
    const cookies = parseCookies();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
      if (!!cookies['portalderepasse.token']) {
        router.replace(ROUTES.home);
      } else {
        setIsLoading(false);
      }

      return () => setIsLoading(false);
    }, [cookies, router]);

    if (isLoading) {
      return (
        <Box sx={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
          <CircularProgress size={80} />
        </Box>
      );
    }

    return <WrappedComponent {...props} />;
  };
}

export default withGuestPage;
