'use client';
import { ReactNode } from 'react';

import { ModuleDynamicTabsProvider } from '@/contexts/Module/ModuleDynamicTabs';

interface ICustomerLayoutProps {
  children: ReactNode;
}

const CustomerLayout = ({ children }: ICustomerLayoutProps) => {
  return (
    <ModuleDynamicTabsProvider module="customers">
      {children}
    </ModuleDynamicTabsProvider>
  );
};

export default CustomerLayout;
