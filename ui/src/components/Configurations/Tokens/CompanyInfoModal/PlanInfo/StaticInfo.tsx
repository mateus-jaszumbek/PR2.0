'use client';

import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import LabeledPlanInfo from '@/components/Configurations/Tokens/CompanyInfoModal/PlanInfo/LabeledInfo';
import { useAuth } from '@/contexts/AuthContext';
import { BillingInterval } from '@/types/api/plans';
import { Box, Typography } from '@mui/material';

type PlanInfoValueProps = { info: string | number };

function PlanStaticInfoDisplay() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { watch } = useFormContext();

  const fields = [
    'plan_name',
    'billing_interval',
    'valid_until',
    'total_discount_micros',
    'total_amount_micros',
    'installments_count',
  ];

  const [
    name,
    period,
    validUntil,
    discountMicros,
    planValue,
    installmentsCount,
  ] = watch(fields);

  const periodLabel = {
    [BillingInterval.MONTHLY]: t('Mensal'),
    [BillingInterval.QUARTERLY]: t('Trimestral'),
    [BillingInterval.SEMIANNUALLY]: t('Semestral'),
    [BillingInterval.ANNUALLY]: t('Anual'),
  }[period as BillingInterval];

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(user?.language_preference);
  };

  const formatMicroCurrency = (value: number) => {
    return new Intl.NumberFormat(user?.language_preference, {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 1000000);
  };

  const installmentsLabel = `${installmentsCount} x ${formatMicroCurrency(
    (planValue - discountMicros) / installmentsCount,
  )}`;

  const totalAmountMicros = planValue - discountMicros;

  return (
    <>
      <LabeledPlanInfo label={t('Plano')}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <PlanInfoValue info={name} />
          <PlanInfoValue info={periodLabel} />
        </Box>
      </LabeledPlanInfo>

      <LabeledPlanInfo label={t('Validade do plano')}>
        <PlanInfoValue info={validUntil ? formatDate(validUntil) : '-'} />
      </LabeledPlanInfo>

      <LabeledPlanInfo label={t('Valor Plano')}>
        <PlanInfoValue info={formatMicroCurrency(planValue)} />
      </LabeledPlanInfo>

      <LabeledPlanInfo label={t('Desconto')}>
        <PlanInfoValue info={formatMicroCurrency(discountMicros)} />
      </LabeledPlanInfo>

      <LabeledPlanInfo label={t('Pagamento')}>
        <PlanInfoValue info={installmentsLabel} />
      </LabeledPlanInfo>

      <LabeledPlanInfo label={t('Valor total')}>
        <PlanInfoValue info={formatMicroCurrency(totalAmountMicros)} />
      </LabeledPlanInfo>
    </>
  );
}

function PlanInfoValue({ info }: PlanInfoValueProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: 'primary.main',
      }}
    >
      <Typography variant="body1" sx={{ fontWeight: 500 }}>
        {info}
      </Typography>
    </Box>
  );
}

export default PlanStaticInfoDisplay;
