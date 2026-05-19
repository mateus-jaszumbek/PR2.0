import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination } from '@/types/api';
import { ICompany } from '@/types/api/companies';
import { IPlanSubscription, IPlanSubscriptionLog } from '@/types/api/plans';
import { handleErrorAsync } from '@/utils/handlers';

const PAGE_SIZE = 10 as const;

type Nullable<T> = T | null;

interface IRegisteredCompanyDetailsContext {
  company: Nullable<ICompany>;
  setCompany: Dispatch<SetStateAction<Nullable<ICompany>>>;
  planSubscription: Nullable<IPlanSubscription>;
  setPlanSubscription: Dispatch<SetStateAction<Nullable<IPlanSubscription>>>;
  planSubscriptionsLogs: Nullable<IApiPagination<IPlanSubscriptionLog>>;
  setPlanSubscriptionsLogs: Dispatch<
    SetStateAction<Nullable<IApiPagination<IPlanSubscriptionLog>>>
  >;
}

const RegisteredCompanyDetailsContext = createContext(
  {} as IRegisteredCompanyDetailsContext,
);

RegisteredCompanyDetailsContext.displayName = 'RegisteredCompanyDetailsContext';

interface IRegisteredCompanyDetailsProviderProps {
  children: ReactNode;
}

export const RegisteredCompanyDetailsProvider = ({
  children,
}: IRegisteredCompanyDetailsProviderProps) => {
  const [company, setCompany] = useState<Nullable<ICompany>>(null);
  const [planSubscriptionsLogs, setPlanSubscriptionsLogs] =
    useState<Nullable<IApiPagination<IPlanSubscriptionLog>>>(null);
  const [planSubscription, setPlanSubscription] =
    useState<Nullable<IPlanSubscription>>(null);

  return (
    <RegisteredCompanyDetailsContext.Provider
      value={{
        company,
        setCompany,
        planSubscription,
        setPlanSubscription,
        planSubscriptionsLogs,
        setPlanSubscriptionsLogs,
      }}
    >
      {children}
    </RegisteredCompanyDetailsContext.Provider>
  );
};

export const useRegisteredCompanyDetails = (companyId: number) => {
  const context = useContext(RegisteredCompanyDetailsContext);

  if (!context) {
    throw new Error(
      'useRegisteredCompanyDetails must be used within a RegisteredCompanyDetailsProvider',
    );
  }

  const [, loading] = useFirstDataFetch<ICompany>({
    url: `/api/companies/${companyId}/`,
    onSuccess: (data) => context.setCompany(data),
    onError: (error) => Toast('error', error.message),
    preventFetch: !!context.company,
  });

  return { company: context.company, loading };
};

export const useRegisteredCompanyPlanSubscription = (
  companyId: number,
  preventInitialFetch: boolean = false,
) => {
  const context = useContext(RegisteredCompanyDetailsContext);

  if (!context) {
    throw new Error(
      'useRegisteredCompanyDetails must be used within a RegisteredCompanyDetailsProvider',
    );
  }

  const [, loading] = useFirstDataFetch<IPlanSubscription[]>({
    url: `/api/plan_subscriptions/?is_active=true&company=${companyId}`,
    onSuccess: (data) => context.setPlanSubscription(data[0]),
    onError: (error) => Toast('error', error.message),
    preventFetch: !!context.planSubscription || preventInitialFetch,
  });

  return {
    planSubscription: context.planSubscription,
    setPlanSubscription: context.setPlanSubscription,
    loading,
  };
};

export const useRegisteredCompanyPlanSubscriptionLogs = (
  companyId: number,
  preventInitialFetch: boolean = false,
) => {
  const context = useContext(RegisteredCompanyDetailsContext);
  const [loading, setLoading] = useState(false);
  const firstRenderRef = useRef(true);

  if (!context) {
    throw new Error(
      'useRegisteredCompanyDetails must be used within a RegisteredCompanyDetailsProvider',
    );
  }

  const loadInitialLogs = async (companyId: number) => {
    setLoading(true);
    const params = new URLSearchParams({
      company: String(companyId),
      page_size: String(PAGE_SIZE),
    });

    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<IPlanSubscriptionLog>>(
        `/api/plan_subscription_logs/?${params}`,
      );
      return data;
    }).finally(() => setLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }
    context.setPlanSubscriptionsLogs(response);
  };

  const loadMoreLogs = async () => {
    if (!context.planSubscriptionsLogs) return;

    const nextUrl = context.planSubscriptionsLogs.next;
    if (!nextUrl) return;

    const [response, error] = await handleErrorAsync(async () => {
      const { data } =
        await api.get<IApiPagination<IPlanSubscriptionLog>>(nextUrl);
      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    context.setPlanSubscriptionsLogs((prev) => {
      if (!prev) return null;
      const results = [...prev.results, ...response.results];
      return { ...prev, ...response, results };
    });
  };

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;

      if (!context.planSubscriptionsLogs && !preventInitialFetch) {
        (async () => await loadInitialLogs(companyId))();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    planSubscriptionsLogs: context.planSubscriptionsLogs,
    loadInitialLogs,
    loadMoreLogs,
    loading,
  };
};
