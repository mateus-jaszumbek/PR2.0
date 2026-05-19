'use client';
import { ReactNode } from 'react';

import { ModuleDynamicTabsProvider } from '@/contexts/Module/ModuleDynamicTabs';

interface IAnalysisLayoutProps {
  children: ReactNode;
}

const AnalysisLayout = ({ children }: IAnalysisLayoutProps) => {
  return <ModuleDynamicTabsProvider>{children}</ModuleDynamicTabsProvider>;
};

export default AnalysisLayout;
