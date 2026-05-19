'use client';

import { useEffect, useRef, useState } from 'react';

import { useModuleDynamicTabs } from '@/contexts/Module/ModuleDynamicTabs';
import { useSearchParamsQuery } from '@/hooks/useSearchParamsQuery';
import { Toast } from '@/lib/Toast';
import { PaginationWithLoading } from '@/types/api';
import { IModule } from '@/types/api/module';
import { getModuleList } from '@/utils/module';

const MODULE_PAGE_SIZE = 10 as const;

type ModuleType = 'analysis' | 'contracts' | 'customers';

type FetchModuleOpts = { messageEmpty?: string };

const useModuleList = <T = IModule>(moduleType: ModuleType) => {
  const firstRender = useRef(true);
  const controller = useRef(new AbortController());
  const { isLoadingTabs } = useModuleDynamicTabs();
  const { paramsAsObject, updateSearchParams, setParamsAsObject } =
    useSearchParamsQuery();

  const [modules, setModules] = useState<PaginationWithLoading<T>>({
    count: 0,
    isLoading: false,
    next: null,
    previous: null,
    results: [] as T[],
  });

  const page = Number(paramsAsObject.page) || 1;

  const setIsLoading = (isLoading: boolean) => {
    setModules((prev) => ({ ...prev, isLoading }));
  };

  const createDefaultParams = (updated: Record<string, string>) => ({
    ...paramsAsObject,
    page_size: String(MODULE_PAGE_SIZE),
    ...updated,
  });

  const fetchModuleList = async (
    filters: Record<string, string>,
    opts: FetchModuleOpts = {},
  ) => {
    const activeFilters = Object.entries(filters).reduce(
      (acc: Record<string, string>, [key, value]) => {
        if (value) acc[key] = value;
        return acc;
      },
      {},
    );

    controller.current.abort();
    controller.current = new AbortController();
    const signal = controller.current.signal;

    setIsLoading(true);

    const params = { page: '1', ...activeFilters };
    setParamsAsObject(params);

    const [result, error] = await getModuleList<T>(
      { ...params, page_size: String(MODULE_PAGE_SIZE) },
      { signal, module: moduleType },
    ).finally(() => setIsLoading(false));

    if (signal.aborted) return { hasResults: false };

    if (error) {
      Toast('error', error.message);
      return { hasResults: false };
    }

    if (Object.keys(activeFilters).length > 0 && result.results.length === 0) {
      if (opts.messageEmpty) Toast('info', opts.messageEmpty);
      setModules((prev) => ({ ...prev, ...result }));
      return { hasResults: false };
    }

    setModules((prev) => ({ ...prev, ...result }));
    return { hasResults: true };
  };

  const refreshAfterDelete = async (wasLastItemOnPage: boolean) => {
    const targetPage = wasLastItemOnPage && page > 1 ? page - 1 : page;
    setIsLoading(true);

    const params = createDefaultParams({
      page: String(targetPage),
      search: paramsAsObject.search || '',
    });

    const [result, error] = await getModuleList<T>(params, {
      module: moduleType,
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setModules((prev) => ({ ...prev, ...result }));
    if (targetPage !== page) {
      updateSearchParams('page', String(targetPage));
    }
  };

  useEffect(() => {
    if (!firstRender.current) return;
    firstRender.current = false;

    (async () => {
      setIsLoading(true);
      const params = createDefaultParams({ page: String(page) });
      const [response, error] = await getModuleList<T>(params, {
        module: moduleType,
      }).finally(() => setIsLoading(false));

      if (error) return Toast('error', error.message);
      setModules((prev) => ({ ...prev, ...response }));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleType]);

  return {
    currentPage: Math.ceil(modules.count / MODULE_PAGE_SIZE),
    isLoading: isLoadingTabs || modules.isLoading,
    fetchModuleList,
    refreshAfterDelete,
    filters: paramsAsObject,
    modules,
  };
};

export default useModuleList;
