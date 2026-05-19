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

const NewAnalysisPage = () => {
  const router = useRouter();
  const { t } = useTranslation();

  const breadcrumbsLinks = [
    { label: t('Análises'), href: ROUTES.analysis.index },
    { label: t('Nova análise') },
  ];

  const handleSubmit = async (submittedAnalysis: SubmittedModule) => {
    const [response, error] = await handleErrorAsync(
      async () => {
        const { data } = await api.post('/api/analysis/', {
          customers: submittedAnalysis.customers,
          dynamic_values: submittedAnalysis.dynamic_values,
          responsible_users: submittedAnalysis.responsible_users,
          company_partners: submittedAnalysis.company_partners,
          required_dynamic_fields: submittedAnalysis.required_dynamic_fields,
          unrequired_dynamic_fields:
            submittedAnalysis.unrequired_dynamic_fields,
        });

        return data;
      },
      {
        biddenMessage: t(
          'Você não tem autorização para criar uma nova análise',
        ),
      },
    );

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Análise criada com sucesso!'));
    router.replace(`${ROUTES.analysis.edit}/?id=${response.id}`);
  };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Nova análise')}
        breadcrumbsLinks={breadcrumbsLinks}
      />

      <Box width="100%" flexGrow={1} mt={2}>
        <ModuleFormProvider moduleType="analysis" onSubmit={handleSubmit}>
          <ModulesForm />
        </ModuleFormProvider>
      </Box>
    </Box>
  );
};

export default NewAnalysisPage;
