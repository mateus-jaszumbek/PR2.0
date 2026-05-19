'use client';

import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IUser } from '@/types/api/users';
import { ROUTES, withCustomBRCellPhoneOnlyCountry } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { getUpdateUserDataSchema } from '@/validators/user';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@mui/material';
import Grid from '@mui/material/Grid2';

const EditUserForm = () => {
  const router = useRouter();
  const { t } = useTranslation();
  const { user, updateUser } = useAuth();

  const handleSubmit = async (data: FieldValues) => {
    const [updatedUser, error] = await handleErrorAsync(async () => {
      const updateUserPromise = api.patch<IUser>('/auth/users/me/', {
        name: data.name,
        phone: data.phone || null,
      });

      const hasChangedEmail = data.email !== user?.email;

      if (!hasChangedEmail) {
        const response = await updateUserPromise;
        return response.data;
      }

      const updateEmailPromise = api.post('/auth/users/set_email/', {
        new_email: data.email,
      });

      const [updatedUser] = await Promise.all([
        updateUserPromise,
        updateEmailPromise,
      ]);

      return {
        ...updatedUser.data,
        verified_email: false,
        verified_email_at: null,
        email: data.email,
      };
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    updateUser(updatedUser);
    Toast('success', t('Dados atualizados com sucesso!'));
    router.replace(ROUTES.my_profile.index);
  };

  const initialValues = {
    name: user?.name,
    email: user?.email,
    phone: user?.phone || '',
  };

  return (
    <CustomForm
      height="100%"
      onSubmit={handleSubmit}
      resolver={zodResolver(getUpdateUserDataSchema())}
      defaultValues={initialValues}
      values={initialValues}
    >
      {({ formState: { isSubmitting } }) => (
        <Grid
          container
          direction="column"
          spacing={3}
          height="100%"
          sx={{ justifyContent: 'flex-start', alignItems: 'center' }}
        >
          <Grid size={12}>
            <CustomTextField name="name" label={t('Nome completo')} fullWidth />
          </Grid>

          <Grid container spacing={2} size={12}>
            <Grid size={{ xs: 12, md: 6 }}>
              <CustomFormPhoneInput
                name="phone"
                label={t('Celular')}
                countries={withCustomBRCellPhoneOnlyCountry}
                fullWidth
              />
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <CustomTextField name="email" label={t('E-mail')} fullWidth />
            </Grid>
          </Grid>

          <Grid
            size={{ xs: 12, md: 2.5, lg: 2 }}
            offset={{ md: 9.5, lg: 10 }}
            sx={{
              flex: { xs: 1, md: 0 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: { xs: 'flex-end', md: 'flex-start' },
            }}
          >
            <Button
              sx={{ my: 2, textTransform: 'none', alignSelf: 'flex-end' }}
              loading={isSubmitting}
              variant="contained"
              type="submit"
              fullWidth
            >
              {t('Salvar')}
            </Button>
          </Grid>
        </Grid>
      )}
    </CustomForm>
  );
};

export default EditUserForm;
