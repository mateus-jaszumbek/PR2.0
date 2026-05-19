'use client';

import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import { SubmittedModule } from '@/components/Module/Form';
import ModulesForm from '@/components/Module/Form';
import { ModuleFormProvider } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Box } from '@mui/material';

const NewContractsPage = () => {
  const router = useRouter();
  const { t } = useTranslation();

  const breadcrumbsLinks = [
    { label: t('Contratos'), href: ROUTES.contracts.index },
    { label: t('Novo contrato') },
  ];

  const handleSubmit = async (submittedContracts: SubmittedModule) => {
    const [response, error] = await handleErrorAsync(
      async () => {
        const { data } = await api.post('/api/contracts/', {
          customers: submittedContracts.customers,
          dynamic_values: submittedContracts.dynamic_values,
          responsible_users: submittedContracts.responsible_users,
          company_partners: submittedContracts.company_partners,
          required_dynamic_fields: submittedContracts.required_dynamic_fields,
          unrequired_dynamic_fields:
            submittedContracts.unrequired_dynamic_fields,
        });

        return data;
      },
      {
        biddenMessage: t(
          'Você não tem autorização para criar uma novo contrato',
        ),
      },
    );

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Contrato criado com sucesso!'));
    router.replace(`${ROUTES.contracts.edit}/?id=${response.id}`);
  };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Novo contrato')}
        breadcrumbsLinks={breadcrumbsLinks}
      />

      <Box width="100%" flexGrow={1} mt={2}>
        <ModuleFormProvider moduleType="contracts" onSubmit={handleSubmit}>
          <ModulesForm />
        </ModuleFormProvider>
      </Box>
    </Box>
  );
};

export default NewContractsPage;
