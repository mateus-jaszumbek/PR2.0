'use client';

import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import { useAuth } from '@/contexts/AuthContext';
import { calculateRemainingDays, generateWhatsappURL } from '@/utils';
import { TRIAL_PLAN_CODE } from '@/utils/constants';
import { InfoOutlined } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';

const RemainingTrialDays = () => {
  const { user } = useAuth();
  const { t } = useTranslation();

  const planSubscription = user?.membership.company.subscriptions.find(
    ({ is_active }) => is_active,
  );
  const plan = planSubscription?.plan;
  const isTrialPlan = plan?.code === TRIAL_PLAN_CODE;

  if (!isTrialPlan || !planSubscription?.valid_until) return null;

  const days = Math.max(
    calculateRemainingDays(new Date(planSubscription.valid_until)),
    0,
  );

  const textSingular = t('Acaba em 1 dia');
  const textPlural = t('Acaba em {{days}} dias', { days });
  const text = days === 1 ? textSingular : textPlural;

  const whatsappUrl = generateWhatsappURL(
    '5511999999999',
    t('Olá, gostaria de saber mais sobre os planos disponíveis!'),
  );

  return (
    <Box
      sx={{
        borderRadius: 2.5,
        p: 2,
        backgroundColor: 'warning.light',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        gap: { xs: 1, sm: 0 },
      }}
    >
      <Box sx={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <InfoOutlined sx={{ color: 'warning.dark' }} />

        <Typography variant="caption" color="warning.dark">
          <strong>{t('Plano {{plan_name}}:', { plan_name: plan.name })}</strong>{' '}
          {text}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          LinkComponent={NextLink}
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ color: 'warning.dark', textDecoration: 'underline' }}
        >
          {t('atualizar plano')}
        </Button>
      </Box>
    </Box>
  );
};

export default RemainingTrialDays;
