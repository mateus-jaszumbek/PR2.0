'use client';

import { useTranslation } from 'react-i18next';

import { useRouter, useSearchParams } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import withRequiredSearchParamsPage from '@/components/HOC/withRequiredSearchParamsPage';
import { SubmittedModule } from '@/components/Module/Form';
import ModulesForm from '@/components/Module/Form';
import { ModuleFormProvider } from '@/contexts/Module/ModuleForm';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModule } from '@/types/api/module';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Box } from '@mui/material';

const EditContractsPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const contractsId = searchParams.get('id');

  const [contracts, loadingContracts] = useFirstDataFetch<IModule>({
    url: `/api/contracts/${contractsId}/`,
    onError: (error) => {
      Toast('error', error.message);
      router.replace(ROUTES.contracts.index);
    },
  });

  const breadcrumbsLinks = [
    { label: t('Contratos'), href: ROUTES.contracts.index },
    { label: t('Editar contrato') },
  ];

  const handleSubmit = async (submittedContracts: SubmittedModule) => {
    const [_, error] = await handleErrorAsync(async () => {
      const { data } = await api.put(`/api/contracts/${contracts?.id}/`, {
        customers: submittedContracts.customers,
        dynamic_values: submittedContracts.dynamic_values,
        responsible_users: submittedContracts.responsible_users,
        company_partners: submittedContracts.company_partners,
        required_dynamic_fields: submittedContracts.required_dynamic_fields,
        unrequired_dynamic_fields: submittedContracts.unrequired_dynamic_fields,
      });

      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Contrato atualizado com sucesso!'));
  };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Editar contrato')}
        breadcrumbsLinks={breadcrumbsLinks}
      />

      <Box width="100%" flexGrow={1} mt={2}>
        <ModuleFormProvider
          module={contracts}
          moduleType="contracts"
          onSubmit={handleSubmit}
        >
          <ModulesForm loadingModule={loadingContracts || !contracts} />
        </ModuleFormProvider>
      </Box>
    </Box>
  );
};

export default withRequiredSearchParamsPage(EditContractsPage, {
  params: ['id'],
  redirectPath: ROUTES.contracts.index,
});
