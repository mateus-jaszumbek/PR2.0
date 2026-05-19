'use client';
import { ReactNode } from 'react';

import { ModuleDynamicTabsProvider } from '@/contexts/Module/ModuleDynamicTabs';

interface IContractsLayoutProps {
  children: ReactNode;
}

const ContractsLayout = ({ children }: IContractsLayoutProps) => {
  return (
    <ModuleDynamicTabsProvider module="contracts">
      {children}
    </ModuleDynamicTabsProvider>
  );
};

export default ContractsLayout;
