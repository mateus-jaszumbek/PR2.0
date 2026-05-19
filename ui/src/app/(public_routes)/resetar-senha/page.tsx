'use client';

import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';

import withRequiredSearchParamsPage from '@/components/HOC/withRequiredSearchParamsPage';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomInputPassword from '@/components/ReactHookForm/CustomInputPassword';
import smallLogo from '@/images/small-logo.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { handleErrorAsync } from '@/utils/handlers';
import { getStrongPasswordSchema } from '@/validators/register';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

const ResetPasswordPage = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));
  const params = useSearchParams();

  const [uid, token] = [params.get('uid'), params.get('token')];

  const handleSubmitForm = async (values: FieldValues) => {
    const { new_password, re_new_password } = values;

    const [, error] = await handleErrorAsync(async () => {
      await api.post('auth/users/reset_password_confirm/', {
        uid,
        token,
        new_password,
        re_new_password,
      });
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Senha alterada com sucesso!'));
    router.push('/login');
  };

  const resetPasswordSchema = z
    .object({
      new_password: getStrongPasswordSchema().and(
        z.string().nonempty(t('A nova senha é obrigatória')),
      ),
      re_new_password: z.string(),
    })
    .superRefine(({ new_password, re_new_password }, ctx) => {
      if (new_password !== re_new_password) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['re_new_password'],
          message: t('As senhas não coincidem!'),
        });
        return;
      }
    });

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={3}
      sx={{
        backgroundColor: 'background.paper',
        p: { xs: 2, sm: 3 },
        borderRadius: { sm: 3 },
        minWidth: { sm: '472px' },
        height: { xs: '100%', sm: 'auto' },
      }}
    >
      <Box
        sx={{
          mt: { xs: 6.25, sm: 0 },
          '& img': { display: { md: 'none' } },
        }}
      >
        {!smUp && (
          <Image src={smallLogo} alt={t('Logo pequena do portal de repasse')} />
        )}

        <Typography fontWeight="medium" fontSize={{ xs: 35, sm: 40 }}>
          {t('Redefinir senha')}
        </Typography>
      </Box>

      <CustomForm
        onSubmit={handleSubmitForm}
        resolver={zodResolver(resetPasswordSchema)}
        width="100%"
        height="100%"
        sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}
      >
        {({ formState: { isSubmitting } }) => (
          <>
            <Box display="flex" flexDirection="column" gap={2}>
              <CustomInputPassword
                name="new_password"
                label={t('Nova senha')}
                isPasswordCreation
              />
              <CustomInputPassword
                name="re_new_password"
                label={t('Repetir nova senha')}
              />
            </Box>

            <Button
              type="submit"
              loading={isSubmitting}
              variant="contained"
              sx={{
                width: { xs: '100%', md: 'fit-content' },
                alignSelf: { xs: 'center', md: 'end' },
                px: 6,
                mt: { xs: 6, sm: 0 },
              }}
            >
              {t('Enviar')}
            </Button>
          </>
        )}
      </CustomForm>
    </Box>
  );
};

export default withRequiredSearchParamsPage(ResetPasswordPage, {
  params: ['uid', 'token'],
});
