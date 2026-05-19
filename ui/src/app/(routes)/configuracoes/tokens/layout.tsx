'use client';

import { ReactNode } from 'react';

import withSuperUserPage from '@/components/HOC/withSuperUserPage';

type Props = { children: ReactNode };

const TokensLayout = ({ children }: Props) => {
  return <>{children}</>;
};

export default withSuperUserPage(TokensLayout);
