'use client';

import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useRouter, useSearchParams } from 'next/navigation';

import withRequiredSearchParamsPage from '@/components/HOC/withRequiredSearchParamsPage';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Box, CircularProgress } from '@mui/material';

function ValidateEmailPage() {
  const { updateUser } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();
  const searchParams = useSearchParams();

  useEffect(() => {
    const otp_code = searchParams.get('otp_code');

    const validateEmail = async () => {
      const [, error] = await handleErrorAsync(async () => {
        await api.post('/auth/users/verify_email_confirm/', { otp_code });
      });

      if (error) {
        Toast('error', error.message);
      } else {
        Toast('success', t('E-mail validado com sucesso!'));
      }

      updateUser({ verified_email: true });
      router.push(ROUTES.home);
    };

    (async () => await validateEmail())();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  return (
    <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
      <CircularProgress size={80} />
    </Box>
  );
}

export default withRequiredSearchParamsPage(ValidateEmailPage, {
  params: ['otp_code'],
  redirectPath: ROUTES.home,
});
