'use client';
import { ReactNode } from 'react';

import { usePathname } from 'next/navigation';

import ExpiredTrialPlan from '@/components/ExpiredTrialPlan';
import withAuthenticatedPage from '@/components/HOC/withAuthenticatedPage';
import { NavBar } from '@/components/NavBar';
import { SideMenu } from '@/components/SideMenu';
import { useAuth } from '@/contexts/AuthContext';
import { DrawerProvider } from '@/contexts/DrawerContext';
import { IUser } from '@/types/api/users';
import { ROUTES, TRIAL_PLAN_CODE } from '@/utils/constants';
import { Box } from '@mui/material';

interface RoutesLayoutProps {
  children: ReactNode;
}

function RoutesLayout({ children }: RoutesLayoutProps) {
  const { user } = useAuth();

  const showExpiredTrialPlan = useShowExpiredTrialPlan(user);

  return (
    <DrawerProvider>
      <Box component="main" sx={{ height: '100%' }}>
        <NavBar />

        <SideMenu>
          <Box
            sx={{
              height: '100%',
              overflowY: 'auto',
              overflowX: 'hidden',
              padding: { xs: '16px', md: '24px' },
              '&::-webkit-scrollbar': { display: 'none' },
              msOverflowStyle: 'none',
              scrollbarWidth: 'none',
            }}
          >
            {showExpiredTrialPlan && <ExpiredTrialPlan />}
            {!showExpiredTrialPlan && children}
          </Box>
        </SideMenu>
      </Box>
    </DrawerProvider>
  );
}

function useShowExpiredTrialPlan(user: IUser | null) {
  const pathname = usePathname();

  const hasExpired = hasExpiredTrialPlan(user);

  const accessiblePathsOnExpiration: Record<string, string> = {
    my_profile: ROUTES.my_profile.index,
  };

  const isAllowedPath = Object.values(accessiblePathsOnExpiration).some(
    (route) => pathname.includes(route),
  );

  return hasExpired && !isAllowedPath;
}

function hasExpiredTrialPlan(user: IUser | null) {
  if (!user) return false;

  const latestSubscription = user.membership.company.subscriptions.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )[0];

  if (
    !latestSubscription ||
    !latestSubscription?.valid_until ||
    latestSubscription.plan.code !== TRIAL_PLAN_CODE
  ) {
    return false;
  }

  const currentTime = new Date().getTime();
  const expirationTime = new Date(latestSubscription.valid_until).getTime();

  return currentTime > expirationTime;
}

export default withAuthenticatedPage(RoutesLayout);
