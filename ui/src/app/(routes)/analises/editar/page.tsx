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

const EditAnalysisPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const analysisId = searchParams.get('id');

  const [analysis, loadingAnalysis] = useFirstDataFetch<IModule>({
    url: `/api/analysis/${analysisId}/`,
    onError: (error) => {
      Toast('error', error.message);
      router.replace(ROUTES.analysis.index);
    },
  });

  const breadcrumbsLinks = [
    { label: t('Análises'), href: ROUTES.analysis.index },
    { label: t('Editar análise') },
  ];

  const handleSubmit = async (submittedAnalysis: SubmittedModule) => {
    const [_, error] = await handleErrorAsync(async () => {
      const { data } = await api.put(`/api/analysis/${analysis?.id}/`, {
        customers: submittedAnalysis.customers,
        dynamic_values: submittedAnalysis.dynamic_values,
        responsible_users: submittedAnalysis.responsible_users,
        company_partners: submittedAnalysis.company_partners,
        required_dynamic_fields: submittedAnalysis.required_dynamic_fields,
        unrequired_dynamic_fields: submittedAnalysis.unrequired_dynamic_fields,
      });

      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Análise atualizada com sucesso!'));
  };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Editar análise')}
        breadcrumbsLinks={breadcrumbsLinks}
      />

      <Box width="100%" flexGrow={1} mt={2}>
        <ModuleFormProvider
          moduleType="analysis"
          module={analysis}
          onSubmit={handleSubmit}
        >
          <ModulesForm loadingModule={loadingAnalysis || !analysis} />
        </ModuleFormProvider>
      </Box>
    </Box>
  );
};

export default withRequiredSearchParamsPage(EditAnalysisPage, {
  params: ['id'],
  redirectPath: ROUTES.analysis.index,
});
