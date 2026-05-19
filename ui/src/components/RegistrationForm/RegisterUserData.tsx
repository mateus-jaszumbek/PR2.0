'use client';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomInputPassword from '@/components/ReactHookForm/CustomInputPassword';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import FormFooter from '@/components/RegistrationForm/FormFooter';
import {
  inputCpfMask,
  withCustomBRCellPhoneOnlyCountry,
} from '@/utils/constants';
import { Box, Button } from '@mui/material';

interface IRegisterUserDataProps {
  onClickNext: () => void;
}

export default function RegisterUserData({
  onClickNext,
}: IRegisterUserDataProps) {
  const { t } = useTranslation();
  const { trigger, formState, getValues, setError } = useFormContext();

  const handleClick = async () => {
    const fields = ['name', 'phone', 'email', 'cpf', 'password', 're_password'];

    await trigger(fields);
    if (getValues('password') !== getValues('re_password')) {
      setError('re_password', { message: t('As senhas não coincidem!') });
    }

    const hasUserErrors = Object.keys(formState.errors).some((errorKey) =>
      fields.includes(errorKey),
    );

    if (!hasUserErrors) onClickNext();
  };

  const disableInput = (name: string) => {
    return !!formState.defaultValues?.[name];
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <CustomTextField
        autoFocus
        name="name"
        label={t('Nome completo')}
        required
        disabled={disableInput('name')}
      />

      <Box
        display="flex"
        flexDirection={{ xs: 'column', sm: 'row' }}
        width="100%"
        gap={2}
      >
        <CustomFormInputMask
          name="cpf"
          label="CPF"
          mask={inputCpfMask}
          required
          fullWidth
          disabled={disableInput('cpf')}
        />
        <CustomFormPhoneInput
          name="phone"
          label={t('Celular')}
          disabled={disableInput('phone')}
          countries={withCustomBRCellPhoneOnlyCountry}
          fullWidth
        />
      </Box>

      <CustomTextField
        name="email"
        label={t('Endereço de e-mail')}
        disabled={disableInput('email')}
        required
      />
      <CustomInputPassword name="password" isPasswordCreation required />
      <CustomInputPassword
        name="re_password"
        label={t('Repetir senha')}
        required
      />

      <FormFooter>
        <Button
          onClick={handleClick}
          variant="contained"
          sx={{
            width: '100%',
            minWidth: { md: 'fit-content' },
            maxWidth: { md: '146px' },
          }}
        >
          {t('Próximo')}
        </Button>
      </FormFooter>
    </Box>
  );
}
