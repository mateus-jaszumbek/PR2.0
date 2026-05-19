'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const useSearchParamsQuery = () => {
  const firstRender = useRef(true);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [paramsAsObject, setParamsAsObject] = useState(() =>
    toObject(searchParams),
  );

  const updateSearchParams = useCallback((name: string, value: string) => {
    setParamsAsObject((prev) => {
      const params = new URLSearchParams(prev);
      if (value) params.set(name, value);
      if (!value) params.delete(name);
      return toObject(params);
    });
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const params = new URLSearchParams(paramsAsObject);
    router.replace(`${pathname}?${params.toString()}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsAsObject]);

  return {
    searchParams,
    updateSearchParams,
    paramsAsObject,
    setParamsAsObject,
  };
};

function toObject(params: URLSearchParams) {
  return Object.fromEntries(params.entries());
}
