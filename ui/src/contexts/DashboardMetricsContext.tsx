'use client';

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IMetrics } from '@/types/api/metrics';
import { dateZeroHour } from '@/utils';
import { handleErrorAsync } from '@/utils/handlers';

type DashboardMetricsModule = 'analysis' | 'contracts';

type DashboardMetricsContext = {
  module: DashboardMetricsModule;
  setModule: Dispatch<SetStateAction<DashboardMetricsModule>>;
  filters: Record<string, string>;
  setFilters: Dispatch<SetStateAction<Record<string, string>>>;
  metrics: IMetrics | null;
  setMetrics: Dispatch<SetStateAction<IMetrics | null>>;
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
};

const DashboardMetricsContext = createContext({} as DashboardMetricsContext);
DashboardMetricsContext.displayName = 'DashboardMetricsContext';

type ProviderProps = { children: ReactNode };

const endpointMapper: Record<DashboardMetricsModule, string> = {
  analysis: 'analysis',
  contracts: 'contract',
};

export const DashboardMetricsProvider = ({ children }: ProviderProps) => {
  const firstRender = useRef(true);

  const [module, setModule] = useState<DashboardMetricsModule>('contracts');
  const [metrics, setMetrics] = useState<IMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});

  const getMetricsFunction = makeGetMetrics(setMetrics, setLoading, setFilters);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      (async () => await getMetricsFunction({ module }))();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({
      metrics,
      setMetrics,
      loading,
      setLoading,
      module,
      setModule,
      filters,
      setFilters,
    }),
    [filters, loading, metrics, module],
  );

  return (
    <DashboardMetricsContext.Provider value={value}>
      {children}
    </DashboardMetricsContext.Provider>
  );
};

type UeDashboardMetricsOpts = { onChangeModule?: () => void };

export const useDashboardMetrics = (opts: UeDashboardMetricsOpts = {}) => {
  const { onChangeModule } = opts ?? {};
  const firstRender = useRef(true);

  const context = useContext(DashboardMetricsContext);

  if (!context) {
    throw Error(
      'useDashboardMetrics must be used inside a DashboardMetricsProvider',
    );
  }

  const getMetricsFunction = makeGetMetrics(
    context.setMetrics,
    context.setLoading,
    context.setFilters,
  );

  const updatedModule = useCallback(
    async (updatedModule: DashboardMetricsModule) => {
      context.setModule(updatedModule);
      context.setMetrics(null);
      await getMetricsFunction({ module: updatedModule });
    },
    [context, getMetricsFunction],
  );

  const _getMetrics = useCallback(
    async (filters: Record<string, string> = {}) => {
      await getMetricsFunction({ filters, module: context.module });
    },
    [context.module, getMetricsFunction],
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    onChangeModule?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.module]);

  useEffect(() => {
    context.setMetrics(context.metrics);
    context.setFilters(context.filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context.metrics]);

  return {
    metrics: context.metrics,
    getMetrics: _getMetrics,
    isLoading: context.loading,
    setModule: updatedModule,
    module: context.module,
    filters: context.filters,
  };
};

type GetMetricsParams = {
  module: DashboardMetricsModule;
  filters?: Record<string, string>;
};

async function getMetrics(params?: GetMetricsParams) {
  const { module = 'contracts', filters = {} } = params ?? {};

  const today = new Date();

  const oneMonthAgo = dateZeroHour(
    new Date(today.getFullYear(), today.getMonth(), 1),
  ).toISOString();

  const allFilters = Object.assign(
    { created_at__gt: oneMonthAgo, created_at__lte: today.toISOString() },
    filters,
  );

  const searchParams = new URLSearchParams(allFilters);

  const metricsApiUrl = `/api/workflow_groups/${endpointMapper[module]}_metrics/?${searchParams}`;

  const { data } = await api.get<IMetrics>(metricsApiUrl);
  return { data, filters: allFilters };
}

function makeGetMetrics(
  setMetrics: Dispatch<SetStateAction<IMetrics | null>>,
  setLoading: Dispatch<SetStateAction<boolean>>,
  setFilters: Dispatch<SetStateAction<Record<string, string>>>,
) {
  return async (params?: GetMetricsParams) => {
    setLoading(true);
    const [response, error] = await handleErrorAsync(async () => {
      return await getMetrics(params);
    }).finally(() => setLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setMetrics(response.data);
    setFilters(response.filters);
  };
}
