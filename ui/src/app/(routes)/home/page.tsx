'use client';

import Dashboard from '@/components/Dashboard';
import { DashboardMetricsProvider } from '@/contexts/DashboardMetricsContext';

export default function Home() {
  return (
    <DashboardMetricsProvider>
      <Dashboard />
    </DashboardMetricsProvider>
  );
}
