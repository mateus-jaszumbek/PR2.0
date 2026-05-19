'use client';
import { ReactNode } from 'react';

import withRequiredSearchParamsPage from '@/components/HOC/withRequiredSearchParamsPage';

interface IRegisterLayoutProps {
  children: ReactNode;
}

function RegisterLayout({ children }: IRegisterLayoutProps) {
  return <>{children}</>;
}

export default withRequiredSearchParamsPage(RegisterLayout, {
  params: ['chave'],
});
