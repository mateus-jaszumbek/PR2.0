'use client';

import { useEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomInputPassword from '@/components/ReactHookForm/CustomInputPassword';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import smallLogo from '@/images/small-logo.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IRegistrationInvite } from '@/types/api/registrationInvites';
import { inputCpfMask } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { getCompleteRegistrationSchema } from '@/validators/completeRegistration';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

export default function CompleteRegistration() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { setIsLoading } = useLoading();
  const { t } = useTranslation();

  const [userInviteData, setUserInviteData] = useState<
    IRegistrationInvite | undefined
  >(undefined);

  const handleSubmitForm = async (values: FieldValues) => {
    const [_, error] = await handleErrorAsync(async () => {
      await api.post(
        `/api/company_invites/${userInviteData?.key}/complete/`,
        values,
      );
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Cadastro completado com sucesso!'));
    router.push('/login');
  };

  useEffect(() => {
    setIsLoading(true, { overlayScreen: true });
    const completeRegistration = async () => {
      const key = searchParams.get('chave');

      const [companyInvitesData, companyInvitesDataError] =
        await handleErrorAsync(async () => {
          const { data } = await api.get<IRegistrationInvite>(
            `/api/company_invites/${key}/`,
          );
          return data;
        });

      if (companyInvitesDataError) {
        router.push('/login');

        Toast('error', t('Acesso não autorizado ou chave inválida!'));

        setIsLoading(false);
        return;
      }

      setUserInviteData(companyInvitesData);
      setIsLoading(false);
    };

    completeRegistration();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box
      sx={(theme) => ({
        px: 2,
        py: 8.25,
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        [theme.breakpoints.up('sm')]: {
          p: 3,
          backgroundColor: 'background.paper',
          width: '472px',
          borderRadius: '12px',
        },
      })}
    >
      <CompleteRegistrationHeader />

      {userInviteData && (
        <CustomForm
          onSubmit={handleSubmitForm}
          resolver={zodResolver(getCompleteRegistrationSchema())}
          defaultValues={{
            name: userInviteData?.name || '',
            cpf: userInviteData?.cpf || '',
            email: userInviteData?.email || '',
            password: '',
            re_password: '',
          }}
          display="flex"
          flexDirection="column"
          flex={1}
          gap={2}
        >
          {({ formState: { isSubmitting } }) => (
            <>
              <CustomTextField
                label="Nome completo"
                name="name"
                disabled={!!userInviteData?.['name']}
                required
              />
              <CustomFormInputMask
                name="cpf"
                label="CPF"
                mask={inputCpfMask}
                fullWidth
                disabled={!!userInviteData?.['cpf']}
                required
              />
              <CustomTextField
                label={t('Endereço de e-mail')}
                name="email"
                disabled={!!userInviteData?.['email']}
                required
              />

              <CustomInputPassword
                label={t('Senha')}
                name="password"
                isPasswordCreation
                required
              />
              <CustomInputPassword
                label={t('Confirmar senha')}
                name="re_password"
                required
              />

              <Button
                variant="contained"
                type="submit"
                loading={isSubmitting}
                sx={{
                  paddingX: 4,
                  marginTop: 2.5,
                  width: { xs: '100%', sm: 'fit-content' },
                  alignSelf: { xs: 'center', sm: 'flex-end' },
                }}
              >
                Cadastrar
              </Button>
            </>
          )}
        </CustomForm>
      )}
    </Box>
  );
}

function CompleteRegistrationHeader() {
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 1.5, sm: 0 },
        '& img': { display: { sm: 'none' } },
      }}
    >
      <Box>
        {!smUp && <Image src={smallLogo} alt="Logo" />}

        <Typography
          variant="body2"
          sx={{ fontWeight: 'medium', color: 'text.secondary' }}
        >
          Convite
        </Typography>
      </Box>

      <Typography
        component="h1"
        sx={{ fontWeight: 'medium', fontSize: { xs: 32, sm: 40 } }}
      >
        Complete o cadastro
      </Typography>
    </Box>
  );
}
