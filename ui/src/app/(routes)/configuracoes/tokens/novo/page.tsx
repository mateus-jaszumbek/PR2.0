'use client';

import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import RegistrationInviteForm from '@/components/Configurations/Tokens/RegistrationInviteForm';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Box } from '@mui/material';

const CreateNewRegisterToken = () => {
  const router = useRouter();
  const { setIsLoading } = useLoading();
  const { t } = useTranslation();

  const handleSubmitForm = async (values: FieldValues) => {
    const [response, error] = await handleErrorAsync(async () => {
      setIsLoading(true);
      return await api.post('/api/registration_invites/', values);
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    const params = new URLSearchParams({ chave: response.data.key });

    Toast('success', t('O token de cadastro foi criado com sucesso!'));
    router.replace(`/configuracoes/tokens/editar?${params}`);
  };

  const headerBreadcrumbs = [
    { label: t('Configurações'), href: ROUTES.settings.index },
    { label: t('Tokens de cadastro'), href: ROUTES.settings.tokens.index },
    { label: t('Novo token de cadastro') },
  ];

  return (
    <Box sx={{ width: '100%', position: 'relative', height: { md: '100%' } }}>
      <BreadCrumbsHeader
        title={t('Novo token de cadastro')}
        breadcrumbsLinks={headerBreadcrumbs}
      />

      <RegistrationInviteForm onSubmit={handleSubmitForm} />
    </Box>
  );
};

export default CreateNewRegisterToken;
