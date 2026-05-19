'use client';
import { useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import EditPlanInfo from '@/components/Configurations/Tokens/CompanyInfoModal/PlanInfo/EditInfo';
import PlanStaticInfoDisplay from '@/components/Configurations/Tokens/CompanyInfoModal/PlanInfo/StaticInfo';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import {
  useRegisteredCompanyPlanSubscription,
  useRegisteredCompanyPlanSubscriptionLogs,
} from '@/contexts/RegisteredCompanyDetails';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { BillingInterval, IPlanSubscription } from '@/types/api/plans';
import { dateZeroHour } from '@/utils';
import { handleErrorAsync } from '@/utils/handlers';
import { getUpdatePlanSchema } from '@/validators/registeredCompanyDetails';
import { zodResolver } from '@hookform/resolvers/zod';
import { EditOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Skeleton,
  Typography,
  useMediaQuery,
} from '@mui/material';

interface ICompanyPlanInfoProps {
  companyId: number;
}

type UpdatePlanSubscriptionBody = {
  valid_until: string;
  total_discount_micros: number;
  installments_count: number;
};

type CreatePlanSubscriptionBody = {
  company: number;
  plan_pricing: number;
  total_discount_micros: number;
  installments_count: number;
  valid_until: string;
};

const CompanyPlanInfo = ({ companyId }: ICompanyPlanInfoProps) => {
  const { t } = useTranslation();
  const { planSubscription, setPlanSubscription, loading } =
    useRegisteredCompanyPlanSubscription(companyId);

  const { loadInitialLogs } = useRegisteredCompanyPlanSubscriptionLogs(
    companyId,
    true,
  );

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const [editPlanInfo, setEditPlanInfo] = useState(false);

  const handleEditPlan = () => setEditPlanInfo(true);
  const handleCancelEdit = () => setEditPlanInfo(false);

  const planPricing = planSubscription?.plan_pricing;

  const defaultValues = {
    plan: planSubscription?.plan.id || '',
    plan_pricing: planSubscription?.plan_pricing.id || '',
    plan_name: planSubscription?.plan.name,
    billing_interval: planPricing?.billing_interval || BillingInterval.MONTHLY,
    total_amount_micros: planPricing?.total_amount_micros || 0,
    total_discount_micros: planSubscription?.total_discount_micros || 0,
    installments_count: planSubscription?.installments_count || 1,
    valid_until: planSubscription?.valid_until
      ? dateZeroHour(new Date(planSubscription.valid_until))
      : null,
  };

  const handleSubmit = async (values: FieldValues) => {
    const { plan, plan_pricing } = values;

    const changedPlan = plan !== planSubscription?.plan.id;
    const changedPlanPricing = plan_pricing !== planPricing?.id;

    const [, error] = await handleErrorAsync(async () => {
      if (changedPlan || changedPlanPricing) {
        const payload: CreatePlanSubscriptionBody = {
          plan_pricing,
          company: companyId,
          installments_count: values.installments_count,
          total_discount_micros: values.total_discount_micros,
          valid_until: values.valid_until,
        };

        await createPlanSubscription(payload);
      } else {
        const payload: UpdatePlanSubscriptionBody = {
          installments_count: values.installments_count,
          total_discount_micros: values.total_discount_micros,
          valid_until: values.valid_until,
        };

        await updatePlanSubscription(payload);
      }
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    await loadInitialLogs(companyId);

    Toast('success', t('Plano atualizado com sucesso'));
    setEditPlanInfo(false);
  };

  const updatePlanSubscription = async (body: UpdatePlanSubscriptionBody) => {
    const [data, error] = await handleErrorAsync(async () => {
      const url = `/api/plan_subscriptions/${planSubscription!.id}/`;
      const { data } = await api.patch<IPlanSubscription>(url, body);
      return data;
    });

    if (error) throw Error(error.message);

    setPlanSubscription(data);
  };

  const createPlanSubscription = async (body: CreatePlanSubscriptionBody) => {
    const [data, error] = await handleErrorAsync(async () => {
      const url = '/api/plan_subscriptions/';
      const { data } = await api.post<IPlanSubscription>(url, body);
      return data;
    });

    if (error) throw Error(error.message);

    setPlanSubscription(data);
  };

  const schema = getUpdatePlanSchema();

  return (
    <Box
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.2,
        pb: { xs: editPlanInfo ? 20 : 12, md: 0 },
      }}
    >
      <Box
        sx={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: { xs: 2, md: 1 },
        }}
      >
        <Typography variant="h6">{t('Meu plano')}</Typography>

        {!editPlanInfo && mdUp && (
          <Button
            startIcon={<EditOutlined />}
            sx={{ textTransform: 'none' }}
            onClick={handleEditPlan}
          >
            {t('Editar')}
          </Button>
        )}
      </Box>

      {loading && (
        <Box height="100%" display="flex" flexDirection="column" gap={2}>
          <Skeleton variant="text" width="100%" height={40} />
          <Skeleton variant="rectangular" width="100%" height={75} />
          <Skeleton variant="rectangular" width="100%" height={75} />
          <Skeleton variant="rectangular" width="100%" height={75} />
          <Skeleton variant="rectangular" width="100%" height={75} />
        </Box>
      )}

      {!loading && (
        <>
          <CustomForm
            onSubmit={handleSubmit}
            defaultValues={defaultValues}
            values={defaultValues}
            resolver={zodResolver(schema)}
            display="flex"
            flexDirection="column"
            gap={{ xs: 3, md: 1.5 }}
          >
            {!planSubscription && !editPlanInfo && (
              <Typography variant="body2" color="text.secondary" align="center">
                {t('Não há plano ativo para exibir')}
              </Typography>
            )}

            {!editPlanInfo && planSubscription && <PlanStaticInfoDisplay />}

            {editPlanInfo && (
              <EditPlanInfo
                planSubscription={planSubscription}
                onCancel={handleCancelEdit}
              />
            )}
          </CustomForm>
        </>
      )}

      {!mdUp && !editPlanInfo && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0px 0px 4px 0px #00000040',
            backgroundColor: 'background.paper',
            p: '16px 32px',
            position: 'fixed',
            bottom: 0,
            left: 0,
            width: '100%',
          }}
        >
          <Button
            variant="contained"
            onClick={handleEditPlan}
            startIcon={<EditOutlined />}
            sx={{ textTransform: 'none' }}
          >
            {t('Editar')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default CompanyPlanInfo;
