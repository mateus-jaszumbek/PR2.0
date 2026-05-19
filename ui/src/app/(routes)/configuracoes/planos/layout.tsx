'use client';

import { ReactNode } from 'react';

import withSuperUserPage from '@/components/HOC/withSuperUserPage';

type Props = { children: ReactNode };

const PlansLayout = ({ children }: Props) => {
  return <>{children}</>;
};

export default withSuperUserPage(PlansLayout);
