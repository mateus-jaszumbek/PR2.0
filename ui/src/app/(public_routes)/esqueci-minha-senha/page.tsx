'use client';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import { z } from 'zod';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import smallLogo from '@/images/small-logo.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { handleErrorAsync } from '@/utils/handlers';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  const handleSubmitForm = async ({ email }: FieldValues) => {
    const [, error] = await handleErrorAsync(async () => {
      await api.post('/auth/users/reset_password/', { email });
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    const successMessage = t(
      'Se houver uma conta com este e-mail, você receberá um link para redefinir sua senha.',
    );

    Toast('success', successMessage);
  };

  const forgotPasswordSchema = z.object({
    email: z
      .string()
      .nonempty(t('O e-mail não pode ser vazio'))
      .email({ message: t('O e-mail informado é inválido') }),
  });

  return (
    <>
      <Box
        display="flex"
        flexDirection="column"
        gap={3}
        sx={{
          backgroundColor: 'background.paper',
          p: { xs: 2, sm: 3 },
          borderRadius: { sm: 3 },
          maxWidth: { sm: '472px' },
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
            <Image
              src={smallLogo}
              alt={t('Logo pequena do portal de repasse')}
            />
          )}

          <Typography fontWeight="medium" fontSize={{ xs: 35, sm: 40 }}>
            {t('Esqueci a senha')}
          </Typography>

          <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
            {t(
              'Informe seu e-mail cadastrado, para receber o link de redefinição de senha',
            )}
          </Typography>
        </Box>

        <CustomForm
          onSubmit={handleSubmitForm}
          resolver={zodResolver(forgotPasswordSchema)}
          width="100%"
          height="100%"
          sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          {({ formState: { isSubmitting } }) => (
            <>
              <CustomTextField label={t('E-mail')} name="email" />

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
    </>
  );
};

export default ForgotPasswordPage;
