import { useState } from 'react';

import { useModulesForm } from '@/contexts/Module/ModuleForm';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModuleLog, ModuleLogType } from '@/types/api/module';
import { handleErrorAsync } from '@/utils/handlers';

export const useModuleEvolutionLogs = () => {
  const { moduleType, module } = useModulesForm();
  const [moduleLogs, setModuleLogs] = useState<IModuleLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const moduleMap = {
    analysis: 'analysis',
    contracts: 'contract',
    customer: 'customer',
  }[moduleType];
  const baseEndpoint = `/api/${moduleMap}_logs/?${moduleMap}=${module?.id}`;

  const [_, isFetching] = useFirstDataFetch<IModuleLog[]>({
    url: baseEndpoint,
    onSuccess: (logs) => setModuleLogs(logs),
    onError: (error) => Toast('error', error.message),
  });

  const onFilterLogs = async (logType: ModuleLogType | null) => {
    setIsLoading(true);
    const [response, error] = await handleErrorAsync(async () => {
      const endpoint = `${baseEndpoint}${logType ? `&type=${logType}` : ''}`;
      const { data } = await api.get<IModuleLog[]>(endpoint);
      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setModuleLogs(response);
  };

  return {
    moduleLogs,
    isFetchingLogs: isFetching || isLoading,
    onFilterLogs,
    setModuleLogs,
  };
};
