import { useEffect, useRef, useState } from 'react';

import { AxiosHeaders } from 'axios';

import { api } from '@/services/api';
import { handleErrorAsync } from '@/utils/handlers';

type FirstDataFetchOptions<T> = {
  url: string;
  headers?: AxiosHeaders;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
  onFinally?: () => void;
  preventFetch?: boolean;
};

const useFirstDataFetch = <T>(options: FirstDataFetchOptions<T>) => {
  const { url, headers = {}, onSuccess, onError, preventFetch } = options;

  const [responseData, setApiResponse] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(!preventFetch);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (!isFirstRender.current) return;
    isFirstRender.current = false;

    const fetchData = async () => {
      if (preventFetch) {
        setIsLoading(false);
        return;
      }

      const [response, error] = await handleErrorAsync(async () => {
        return await api.get<T>(url, { headers });
      }).finally(() => setIsLoading(false));

      if (error) {
        onError?.(error);
        return;
      }

      setApiResponse(response.data);
      onSuccess?.(response.data);
    };

    (async () => await fetchData())();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return [responseData, isLoading] as const;
};

export default useFirstDataFetch;
