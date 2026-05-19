'use client';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import Link from 'next/link';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomInputPassword from '@/components/ReactHookForm/CustomInputPassword';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import smallLogo from '@/images/small-logo.svg';
import { cpfMask } from '@/utils/masks';
import { getLoginSchema } from '@/validators/login';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

export default function Login() {
  const { signIn } = useAuth();
  const { t } = useTranslation();
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  const handleSubmitForm = async ({ emailOrCPF, password }: FieldValues) => {
    await signIn({ email: emailOrCPF, password: password });
  };

  const isLikelyCpf = (value: string) =>
    /(\d{3})(\d{3})(\d+)/.test(value.replaceAll('.', ''));

  return (
    <>
      <Box
        display="flex"
        flexDirection="column"
        gap={3}
        sx={(theme) => ({
          px: 2,
          py: '66px',
          [theme.breakpoints.up('sm')]: {
            p: '24px',
            bgcolor: 'background.paper',
            minWidth: '472px',
            borderRadius: '12px',
          },
        })}
      >
        <Box sx={{ '& img': { display: { md: 'none' } } }}>
          {!smUp && (
            <Image
              src={smallLogo}
              alt={t('Logo pequena do portal de repasse')}
            />
          )}

          <Typography fontWeight="medium" fontSize={40}>
            {t('Fazer login')}
          </Typography>
        </Box>

        <CustomForm
          onSubmit={handleSubmitForm}
          resolver={zodResolver(getLoginSchema())}
          defaultValues={{ emailOrCPF: '', password: '' }}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          {({ formState: { isSubmitting }, setValue }) => (
            <>
              <CustomTextField
                name="emailOrCPF"
                label={t('E-mail ou CPF')}
                onChange={(e) => {
                  if (!isLikelyCpf(e.target.value)) return;
                  setValue('emailOrCPF', cpfMask(e.target.value));
                }}
                required
              />

              <CustomInputPassword
                label={t('Senha')}
                name="password"
                required
              />

              <Box display="flex" justifyContent="flex-end" sx={{ my: 1 }}>
                <Link href="/esqueci-minha-senha">
                  <Typography sx={{ color: 'info.main', fontWeight: 'medium' }}>
                    {t('Esqueci minha senha')}
                  </Typography>
                </Link>
              </Box>

              <Box display="flex" justifyContent="flex-end">
                <Button
                  type="submit"
                  variant="contained"
                  loading={isSubmitting}
                  sx={{ width: { xs: '100%', md: '146px' } }}
                >
                  {t('Entrar')}
                </Button>
              </Box>
            </>
          )}
        </CustomForm>
      </Box>
    </>
  );
}
