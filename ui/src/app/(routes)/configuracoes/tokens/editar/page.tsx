'use client';

import { useLayoutEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useSearchParams } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import RegistrationInviteForm from '@/components/Configurations/Tokens/RegistrationInviteForm';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IRegistrationInvite } from '@/types/api/registrationInvites';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Box } from '@mui/material';

const EditRegisterToken = () => {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const { setIsLoading } = useLoading();

  const [registrationInvite, setRegistrationInvite] = useState<
    IRegistrationInvite | undefined
  >(undefined);

  const handleSubmitForm = async (values: FieldValues) => {
    const [_, error] = await handleErrorAsync(async () => {
      setIsLoading(true);
      return await api.patch(
        `/api/registration_invites/${registrationInvite?.key}/`,
        values,
      );
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Convite atualizado com sucesso!'));
  };

  const headerBreadcrumbs = [
    { label: t('Configurações'), href: ROUTES.settings.index },
    { label: t('Tokens de cadastro'), href: ROUTES.settings.tokens.index },
    { label: t('Pendente') },
  ];

  useLayoutEffect(() => {
    setIsLoading(true);

    const keyParams = searchParams.get('chave');

    (async function () {
      const [invite, inviteError] = await handleErrorAsync(async () => {
        const { data } = await api.get<IRegistrationInvite>(
          `/api/registration_invites/${keyParams}/`,
        );
        return data;
      }).finally(() => setIsLoading(false));

      if (inviteError) {
        Toast('error', inviteError.message);
        return;
      }

      setRegistrationInvite(invite);
    })();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box sx={{ width: '100%', position: 'relative', height: { md: '100%' } }}>
      <BreadCrumbsHeader
        title={t('Pendente')}
        breadcrumbsLinks={headerBreadcrumbs}
      />

      <RegistrationInviteForm
        onSubmit={handleSubmitForm}
        registrationInvite={registrationInvite}
      />
    </Box>
  );
};

export default EditRegisterToken;
