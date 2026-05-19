'use client';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomInputPassword from '@/components/ReactHookForm/CustomInputPassword';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { getUpdatePasswordSchema } from '@/validators/user';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button } from '@mui/material';

const EditUserPasswordForm = () => {
  const router = useRouter();
  const { t } = useTranslation();

  const handleSubmit = async (data: FieldValues) => {
    const [, error] = await handleErrorAsync(async () => {
      await api.post('/auth/users/set_password/', data);
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Senha alterada com sucesso!'));
    router.replace(ROUTES.my_profile.index);
  };

  const initialValues = {
    current_password: '',
    new_password: '',
    re_new_password: '',
  };

  return (
    <CustomForm
      onSubmit={handleSubmit}
      defaultValues={initialValues}
      values={initialValues}
      sx={{ display: 'flex', flexDirection: 'column', gap: 3, height: '100%' }}
      resolver={zodResolver(getUpdatePasswordSchema())}
    >
      {({ formState: { isSubmitting } }) => (
        <>
          <CustomInputPassword
            name="current_password"
            label={t('Senha atual')}
          />
          <CustomInputPassword
            name="new_password"
            label={t('Nova senha')}
            isPasswordCreation
          />
          <CustomInputPassword
            name="re_new_password"
            label={t('Repetir nova senha')}
          />
          <Box
            sx={{
              flex: { xs: 1, md: 0 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              my: 2,
            }}
          >
            <Button
              loading={isSubmitting}
              type="submit"
              variant="contained"
              sx={{
                minWidth: { xs: '100%', md: '103px' },
                alignSelf: { xs: 'center', md: 'flex-end' },
                textTransform: 'none',
              }}
            >
              {t('Salvar')}
            </Button>
          </Box>
        </>
      )}
    </CustomForm>
  );
};

export default EditUserPasswordForm;
