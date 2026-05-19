'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import { SubmittedPlan } from '@/components/Configurations/Plans/PlanForm';
import PlansList from '@/components/Configurations/Plans/PlansList';
import GridSkeleton from '@/components/GridSkeleton';
import PlanFormModal from '@/components/Modals/Plans/PlanFormModal';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IPlan } from '@/types/api/plans';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Add } from '@mui/icons-material';
import { Box, Button, useMediaQuery } from '@mui/material';

const PlansPage = () => {
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [plans, setPlans] = useState<IPlan[] | null>(null);
  const [currentPlanId, setCurrentPlanId] = useState<number | null>(null);
  const [openPlanForm, setOpenPlanForm] = useState(false);

  const [, isLoading] = useFirstDataFetch<IPlan[]>({
    url: '/api/plans/',
    onError: (e) => Toast('error', e.message),
    onSuccess: (data) => setPlans(data),
  });

  const currentPlan = plans?.find(({ id }) => id === currentPlanId) || null;

  const breadcrumbsLinks = [
    { label: t('Configurações'), href: ROUTES.settings.index },
    { label: t('Planos') },
  ];

  const handleClickPlan = (planId: number) => {
    setCurrentPlanId(planId);
    setOpenPlanForm(true);
  };

  const handleCloseModal = () => {
    setOpenPlanForm(false);
    setCurrentPlanId(null);
  };

  const handleSubmit = async (plan: SubmittedPlan) => {
    const isEditedPlan = Boolean(currentPlanId);

    const [response, error] = await handleErrorAsync(async () => {
      if (isEditedPlan) {
        return api.put<IPlan>(`/api/plans/${currentPlanId}/`, { ...plan });
      }
      return api.post<IPlan>('/api/plans/', { ...plan });
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    if (!isEditedPlan) {
      Toast('success', t('Plano adicionado com sucesso!'));
      setPlans((prev) => {
        if (!prev) return prev;
        return [...prev, response.data];
      });
    } else {
      Toast('success', t('Plano alterado com sucesso!'));
      setPlans((prev) => {
        if (!prev) return prev;
        return prev.map((plan) => {
          if (plan.id === response.data.id) return response.data;
          return plan;
        });
      });
    }

    handleCloseModal();
  };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        width="100%"
      >
        <Box width={{ xs: '100%', md: 'auto' }}>
          <BreadCrumbsHeader
            title={t('Planos')}
            breadcrumbsLinks={breadcrumbsLinks}
          />
        </Box>

        {mdUp && (
          <Box>
            <Button
              variant="contained"
              onClick={() => setOpenPlanForm(true)}
              startIcon={<Add />}
            >
              {t('Novo plano')}
            </Button>
          </Box>
        )}
      </Box>

      <Box sx={{ my: 3 }}>
        {isLoading && <GridSkeleton />}
        {!isLoading && <PlansList plans={plans} onChoose={handleClickPlan} />}
      </Box>

      <PlanFormModal
        open={openPlanForm}
        onClose={handleCloseModal}
        initialPlan={currentPlan}
        onSubmit={handleSubmit}
      />
    </Box>
  );
};

export default PlansPage;
