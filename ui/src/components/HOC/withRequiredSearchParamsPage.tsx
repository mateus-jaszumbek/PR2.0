'use client';

import { ComponentType, useLayoutEffect, useState } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { ROUTES } from '@/utils/constants';

type OptionsType = { params?: string[]; redirectPath?: string };

function withRequiredSearchParamsPage<T extends object>(
  WrappedComponent: ComponentType<T>,
  { params = [], redirectPath = ROUTES.login }: OptionsType = {},
) {
  return function RequiredSearchParamsGuardedComponent(props: T) {
    const [isLoading, setIsLoading] = useState(true);
    const searchParams = useSearchParams();
    const router = useRouter();

    useLayoutEffect(() => {
      const hasRequiredSearchParams = params.length;
      const hasMissingRequiredParams = !params.every((param) =>
        searchParams.get(param),
      );

      if (hasRequiredSearchParams && hasMissingRequiredParams) {
        router.replace(redirectPath);
      } else {
        setIsLoading(false);
      }

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (isLoading) return;

    return <WrappedComponent {...props} />;
  };
}

export default withRequiredSearchParamsPage;
