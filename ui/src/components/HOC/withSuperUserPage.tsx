'use client';

import { ComponentType, useEffect } from 'react';

import { useRouter } from 'next/navigation';

import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/utils/constants';
import { hasFullPermissions } from '@/utils/permissions';
import { Box, CircularProgress } from '@mui/material';

function withSuperUserPage<T extends object>(
  WrappedComponent: ComponentType<T>,
) {
  return function SuperUserGuardedComponent(props: T) {
    const { user } = useAuth();

    const isSuperUser = user && hasFullPermissions(user);

    const router = useRouter();

    useEffect(() => {
      if (!isSuperUser) router.replace(ROUTES.home);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!isSuperUser) {
      return (
        <Box sx={{ display: 'grid', placeItems: 'center', height: '100%' }}>
          <CircularProgress size={80} />
        </Box>
      );
    }

    return <WrappedComponent {...props} />;
  };
}

export default withSuperUserPage;
