'use client';

import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import InformationRows from '@/components/InformationRows';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { BillingInterval } from '@/types/api/plans';
import {
  calculateRemainingDays,
  formatMicroCurrency,
  formatShortDate,
} from '@/utils';
import { ROUTES } from '@/utils/constants';
import { hasPermission } from '@/utils/permissions';
import { Box, Link as MuiLink, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';

const SUSPEND_PLAN_LINK =
  'https://docs.google.com/forms/d/e/1FAIpQLSdZxyzs6slGotojaNo6BWl7_CixDdMWdGgNL0XN6wmDMkU3hw/viewform?usp=sharing' as const;

const MyPlanPage = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const locale = user?.language_preference || 'pt-BR';

  const canViewPlanSubscription = !!user && hasPermission(user, 'view_plan');
  const canSuspendPlan =
    !!user && hasPermission(user, 'can_schedule_suspension');

  const activePlanSubscription = user?.membership?.company?.subscriptions?.find(
    (sub) => sub.is_active,
  );

  const {
    installments_count = 1,
    total_amount_micros = 0,
    total_discount_micros = 0,
    plan_pricing,
    next_renewal_at,
    plan,
  } = activePlanSubscription || {};

  const totalAmountMicros = total_amount_micros - total_discount_micros;
  const installmentsAmount = totalAmountMicros / (installments_count || 1);

  const interval = plan_pricing?.billing_interval || BillingInterval.MONTHLY;
  const intervalLabels = {
    [BillingInterval.MONTHLY]: t('Mensal'),
    [BillingInterval.QUARTERLY]: t('Trimestral'),
    [BillingInterval.SEMIANNUALLY]: t('Semestral'),
    [BillingInterval.ANNUALLY]: t('Anual'),
  };

  const getRemainderDays = () => {
    if (!next_renewal_at) return null;
    const daysLeft = calculateRemainingDays(new Date(next_renewal_at));
    return `${Math.max(0, daysLeft)} ${daysLeft === 1 ? t('dia') : t('dias')}`;
  };

  const planSubscriptionInfoRows = [
    {
      label: t('Valor'),
      value: formatMicroCurrency(totalAmountMicros, locale),
    },
    {
      label: t('Parcelas'),
      value: `${installments_count}x ${formatMicroCurrency(
        installmentsAmount,
        locale,
      )}`,
    },
    { label: t('Vigência'), value: intervalLabels[interval] },
    {
      label: t('Dias faltantes'),
      value: next_renewal_at ? getRemainderDays() : null,
    },
    {
      label: t('Renovação automática'),
      value: next_renewal_at ? formatShortDate(next_renewal_at, locale) : null,
    },
  ];

  const onPreventSuspension = (event: React.MouseEvent) => {
    event.preventDefault();
    const msg = t('Você não tem permissão para cancelar o plano contratado.');
    Toast('warning', msg);
  };

  const suspensionLinkProps = canSuspendPlan
    ? { href: SUSPEND_PLAN_LINK, target: '_blank', rel: 'noopener' }
    : { href: '#', onClick: onPreventSuspension };

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Meu plano')}
        breadcrumbsLinks={[
          { label: t('Configurações'), href: ROUTES.settings.index },
          { label: t('Meu plano') },
        ]}
      />

      {!canViewPlanSubscription && (
        <Typography color="text.secondary" sx={{ mt: 5, textAlign: 'center' }}>
          {t('Você não tem permissão para ver o plano da empresa.')}
        </Typography>
      )}

      {canViewPlanSubscription && (
        <>
          {!activePlanSubscription && (
            <Typography
              sx={{ mt: 5, textAlign: 'center', color: 'text.secondary' }}
            >
              {t('Nenhum plano ativo no momento.')}
            </Typography>
          )}

          {!!activePlanSubscription && (
            <Box
              sx={{
                mt: 3,
                width: '100%',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <Grid
                container
                columns={12}
                spacing={2.5}
                sx={{
                  borderRadius: 2.5,
                  border: '1px solid #00000033',
                  width: 'min(600px, 100%)',
                  p: 3,
                }}
              >
                <Grid size={6} alignSelf="center">
                  <Typography
                    component="h2"
                    variant="h6"
                    sx={{ fontWeight: 500, color: 'primary.main' }}
                  >
                    {plan?.name || t('Plano desconhecido')}
                  </Typography>
                </Grid>

                <Grid size={6} justifyContent="flex-end" alignSelf="center">
                  <Box
                    display="flex"
                    justifyContent="flex-end"
                    alignItems="center"
                    gap={1}
                  >
                    <Typography
                      variant="body2"
                      sx={{ color: 'successLight.main' }}
                    >
                      {t('Ativo')}
                    </Typography>
                    <Box
                      component="span"
                      width="8px"
                      height="8px"
                      sx={{
                        borderRadius: '50%',
                        backgroundColor: 'successLight.main',
                      }}
                    />
                  </Box>
                </Grid>

                <Grid size={12} sx={{ mt: 1 }}>
                  <InformationRows rows={planSubscriptionInfoRows} />
                </Grid>
              </Grid>

              <MuiLink
                component={Link}
                {...suspensionLinkProps}
                typography={{ fontWeight: '500' }}
              >
                {t('Quero cancelar meu plano!')}
              </MuiLink>
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

export default MyPlanPage;
