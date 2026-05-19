'use client';

import { UIEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';

import useDebounce from '@/hooks/useDebounce';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination } from '@/types/api';
import { handleErrorAsync } from '@/utils/handlers';

type BaseOption = { id: number };

type SelectState<T extends BaseOption> = { list: T[]; next: string | null };

type Options = {
  url: string;
  params?: Record<string, string | number>;
  initialOptionId?: number;
};

const useSelectWithPagedOptions = <T extends BaseOption>(opts: Options) => {
  const { url, initialOptionId, params: propParams = {} } = opts;

  const firstRender = useRef(true);
  const skipFetchOnOpen = useRef(false);
  const abortController = useRef<AbortController>(new AbortController());

  const preventInitialSearch = useRef(true);
  const [isSearching, setIsSearching] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search);

  const [isFetching, setIsFetching] = useState(false);
  const [select, setSelect] = useState<SelectState<T>>({
    list: [],
    next: null,
  });

  const openSelect = async () => {
    if (skipFetchOnOpen.current) return;

    setIsFetching(true);

    const params = new URLSearchParams(stringifyObjValues(propParams));

    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<T>>(`${url}?${params}`);
      return data;
    }).finally(() => setIsFetching(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setSelect((prev) => {
      const newList = response.results || [];
      const list = [...prev.list, ...newList].filter(
        (option, i, self) => i === self.findIndex((o) => o.id === option.id),
      );
      return { ...prev, list, next: response.next };
    });

    skipFetchOnOpen.current = true;
  };

  const onScrollList = async (
    event: UIEvent<HTMLDivElement | HTMLUListElement>,
  ) => {
    if (!select.next || isFetching) return;

    const listBoxEl = event.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = listBoxEl;
    const isBoxBottom = scrollTop >= scrollHeight - clientHeight - 2;

    if (isBoxBottom) {
      setIsFetching(true);
      const [response, error] = await handleErrorAsync(async () => {
        const { data } = await api.get<IApiPagination<T>>(
          select.next as string,
        );
        return data;
      }).finally(() => setIsFetching(false));

      if (error) {
        Toast('error', error.message);
        return;
      }

      setSelect((prev) => {
        const newList = response.results || [];
        const list = [...prev.list, ...newList].filter(
          (option, i, self) => i === self.findIndex((o) => o.id === option.id),
        );
        return { ...prev, list, next: response.next };
      });
    }
  };

  const addOption = (newOption: T) => {
    setSelect((prev) => ({ ...prev, list: [...prev.list, newOption] }));
  };

  const getInitialOption = async () => {
    const [initialOption, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<T>(`${url}${initialOptionId}/`);
      return data;
    });
    if (error) return Toast('error', error.message);

    setSelect((prev) => {
      const list = [...prev.list, initialOption].filter(
        (option, i, self) => i === self.findIndex((o) => o.id === option.id),
      );
      return { ...prev, list };
    });
  };

  const onSearchOptions = async (search: string) => {
    abortController.current.abort();
    abortController.current = new AbortController();
    const signal = abortController.current.signal;

    setIsSearching(true);

    const [response, error] = await handleErrorAsync(async () => {
      const params = new URLSearchParams({
        ...(search && { search }),
        ...stringifyObjValues(propParams),
      });

      const { data } = await api.get<IApiPagination<T>>(`${url}?${params}`, {
        signal,
      });
      return data;
    }).finally(() => setIsSearching(false));

    if (signal.aborted) return;

    if (error) {
      Toast('error', error.message);
      return;
    }

    setSelect((prev) => {
      const newList = response.results || [];
      const list = [...prev.list, ...newList].filter(
        (option, i, self) => i === self.findIndex((o) => o.id === option.id),
      );
      return { ...prev, list, next: response.next };
    });
  };

  useEffect(() => {
    skipFetchOnOpen.current = false;
    setSelect({ next: null, list: [] });
  }, [url]);

  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      if (initialOptionId) (async () => await getInitialOption())();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (preventInitialSearch.current) {
      preventInitialSearch.current = false;
      return;
    }

    (async () => await onSearchOptions(debouncedSearch))();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  return {
    options: select.list,
    hasMore: !!select.next,
    isFetchingInitial: isFetching && !skipFetchOnOpen.current,
    isFetchingMore: isFetching && skipFetchOnOpen.current,
    isSearching,
    addOption,
    openSelect,
    onScrollList,
    onSearchChange: (s: string) => {
      setIsSearching(true);
      setSearch(s);
    },
  };
};

function stringifyObjValues(obj: Object) {
  const parsedValuesEntries = Object.entries(obj).map(([key, value]) => [
    key,
    String(value),
  ]);
  return Object.fromEntries(parsedValuesEntries);
}

export default useSelectWithPagedOptions;
