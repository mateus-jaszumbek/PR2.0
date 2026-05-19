'use client';

import { ChangeEvent, useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { z } from 'zod';

import InputPassword from '@/components/InputPassword';
import PasswordRequirementsList from '@/components/ReactHookForm/CustomInputPassword/PasswordRequirementsList';
import {
  generateDefaultRequirements,
  updateRequirements,
} from '@/components/ReactHookForm/CustomInputPassword/utils';
import { getStrongPasswordSchema } from '@/validators/register';
import { Box, TextFieldProps } from '@mui/material';

type CustomInputPasswordProps = Omit<TextFieldProps, 'name' | 'required'> & {
  name?: string;
  required?: boolean | string;
  isPasswordCreation?: boolean;
  keepValidationOnChange?: boolean;
};

type ChangeEventType = ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

export default function CustomInputPassword(props: CustomInputPasswordProps) {
  const {
    keepValidationOnChange = false,
    required = false,
    isPasswordCreation = false,
    name = 'password',
    onChange,
    onBlur,
    value,
    ...textFieldProps
  } = props;

  const defaultRequirements = generateDefaultRequirements();
  const generateInitialRequirements = () => {
    try {
      getStrongPasswordSchema().parse(getValues(name));
      return defaultRequirements;
    } catch (error) {
      if (!(error instanceof z.ZodError)) return defaultRequirements;
      if (error.errors[0].code === 'invalid_type')
        return defaultRequirements.map((req) => ({ ...req, achieved: false }));

      return updateRequirements(defaultRequirements, error.issues);
    }
  };

  const { register, formState, setError, clearErrors, getValues } =
    useFormContext();

  const [passwordRequirements, setPasswordRequirements] = useState(
    generateInitialRequirements,
  );

  const handleChange = async (event: ChangeEventType) => {
    onChange?.(event);

    if (!keepValidationOnChange) clearErrors(name);

    if (!isPasswordCreation) return;

    try {
      getStrongPasswordSchema().parse(event.target.value);
      setPasswordRequirements(defaultRequirements);
      clearErrors('requirements_error');
    } catch (error) {
      if (!(error instanceof z.ZodError)) return;
      setError('requirements_error', {});
      setPasswordRequirements((prev) => updateRequirements(prev, error.issues));
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <InputPassword
        fullWidth
        key={name}
        required={!!required}
        {...textFieldProps}
        {...register(name, { required, onChange: handleChange, onBlur, value })}
        error={!!formState.errors[name]}
        helperText={formState.errors[name]?.message as string}
      />

      {isPasswordCreation && (
        <PasswordRequirementsList requirements={passwordRequirements} />
      )}
    </Box>
  );
}
