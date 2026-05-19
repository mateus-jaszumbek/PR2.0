import { useCallback, useState } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IRegistrationInvite } from '@/types/api/registrationInvites';
import { handleErrorAsync } from '@/utils/handlers';

type RegistrationDataState = IRegistrationInvite | null;

type IRegistrationInviteKeys = keyof IRegistrationInvite;

const useRegistrationKey = () => {
  const router = useRouter();
  const [isFetching, setIsFetching] = useState(false);

  const searchParams = useSearchParams();

  const parseRegistrationData = (registrationData: IRegistrationInvite) => {
    const keys = Object.keys(registrationData) as IRegistrationInviteKeys[];
    const initialValues = keys.reduce(
      (acc, key) => {
        if (!registrationData[key]) {
          acc[key] = '';
        } else {
          acc[key] = registrationData[key];
        }
        return acc;
      },
      {} as Record<IRegistrationInviteKeys, unknown>,
    );

    return {
      ...initialValues,
      password: '',
      re_password: '',
      no_cnpj: false,
      initial_analysis_number: 1,
      initial_contract_number: 1,
    };
  };

  const tokenKey = searchParams.get('chave');

  const getRegisterValues = useCallback(async () => {
    if (!tokenKey) return null;
    setIsFetching(true);

    const [response, error] = await handleErrorAsync(async () => {
      const endpoint = `/api/registration_invites/${tokenKey}/`;
      const response = await api.get<IRegistrationInvite>(endpoint);
      return response.data;
    }).finally(() => setIsFetching(false));

    if (error) {
      Toast('error', error.message);
      router.replace('/login');
      return null;
    }

    return parseRegistrationData(response);
  }, [router, tokenKey]);

  return { getRegisterValues, tokenKey, isFetchingToken: isFetching };
};

export type { RegistrationDataState };
export default useRegistrationKey;
