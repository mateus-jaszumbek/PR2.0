'use client';
import { MouseEvent, useRef, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { useRouter, useSearchParams } from 'next/navigation';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import RegisterCompanyData from '@/components/RegistrationForm/RegisterCompanyData';
import RegisterUserData from '@/components/RegistrationForm/RegisterUserData';
import RegistrationHeader from '@/components/RegistrationForm/RegistrationHeader';
import useRegistrationKey from '@/components/RegistrationForm/useRegistrationKey';
import VerifyEmail from '@/components/RegistrationForm/VerifyEmail';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { getRegisterSchema } from '@/validators/register';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, CircularProgress } from '@mui/material';

interface IRegistrationFields {
  name: string;
  phone: string;
  email: string;
  cpf: string;
  password: string;
  re_password: string;
  cnpj: string;
  company_full_name: string;
  company_display_name: string;
  no_cnpj: boolean;
  initial_analysis_number: number;
  initial_contract_number: number;
}

enum RegistrationSteps {
  USER_DATA = 1,
  COMPANY_DATA,
  VERIFY_EMAIL,
}

export default function RegistrationForm() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { getRegisterValues, tokenKey, isFetchingToken } = useRegistrationKey();

  const emailKey = searchParams.get('chave-email');

  const emailRef = useRef<string>('');
  const [registrationStep, setRegistrationStep] = useState(
    RegistrationSteps.USER_DATA,
  );

  const handleBackPage = () => {
    setRegistrationStep((prev) => prev - 1);
  };

  const getApiUrl = () => {
    let url = '/auth/users/';

    if (emailKey) {
      url += `?email_key=${emailKey}`;
    }

    return url;
  };

  const handleSubmitForm = async (values: FieldValues) => {
    const payload = generatePayload(values as IRegistrationFields);

    const [_, error] = await handleErrorAsync(async () => {
      await api.post(getApiUrl(), {
        ...payload,
        registration_invite: tokenKey,
      });
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    if (!emailKey) {
      emailRef.current = values.email;
      setRegistrationStep(RegistrationSteps.VERIFY_EMAIL);
      return;
    }

    const message = t(
      'O seu cadastro foi realizado com sucesso! Faça login para acessar a plataforma.',
    );
    Toast('success', message);
    router.replace(ROUTES.login);
  };

  const goToNextStep = () => {
    setRegistrationStep((prev) => prev + 1);
  };

  const goToAccount = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    router.push('/login');
  };

  const registrationComponents = {
    [RegistrationSteps.USER_DATA]: (
      <RegisterUserData onClickNext={goToNextStep} />
    ),
    [RegistrationSteps.COMPANY_DATA]: <RegisterCompanyData />,
    [RegistrationSteps.VERIFY_EMAIL]: (
      <VerifyEmail
        onClickAccessAccount={goToAccount}
        email={emailRef.current}
      />
    ),
  };

  return (
    <>
      <RegistrationHeader
        currentStep={registrationStep}
        onBack={handleBackPage}
      />

      <CustomForm
        onSubmit={handleSubmitForm}
        resolver={zodResolver(getRegisterSchema())}
        defaultValues={getRegisterValues}
        display="flex"
        flexDirection="column"
        flex={1}
        gap={2}
      >
        {!isFetchingToken && (
          <Box flex={1}>{registrationComponents[registrationStep]}</Box>
        )}
        {isFetchingToken && (
          <Box flex={1} sx={{ display: 'grid', placeItems: 'center' }}>
            <CircularProgress size={50} />
          </Box>
        )}
      </CustomForm>
    </>
  );
}

function generatePayload(values: IRegistrationFields) {
  let payload = {
    name: values.name,
    phone: values.phone || null,
    email: values.email,
    cpf: values.cpf,
    password: values.password,
    re_password: values.re_password,
    initial_analysis_number: values.initial_analysis_number,
    initial_contract_number: values.initial_contract_number,
  };

  if (!values.no_cnpj) {
    Object.assign(payload, {
      company_cnpj: values.cnpj,
      company_full_name: values.company_full_name,
      company_display_name: values.company_display_name,
      initial_analysis_number: values.initial_analysis_number,
      initial_contract_number: values.initial_contract_number,
    });
  }

  return payload;
}

export { RegistrationSteps };
