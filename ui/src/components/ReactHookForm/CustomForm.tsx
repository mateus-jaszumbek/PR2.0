'use client';
import { ReactNode } from 'react';
import {
  FieldValues,
  FormProvider,
  Resolver,
  useForm,
  UseFormReturn,
} from 'react-hook-form';

import { Box, BoxProps } from '@mui/material';

type CustomFormProps = Omit<BoxProps<'form'>, 'onSubmit' | 'children'> & {
  onSubmit: (fieldValues: FieldValues) => void;
  defaultValues?: FieldValues | (() => Promise<FieldValues>);
  values?: FieldValues;
  disabled?: boolean;
  resolver?: Resolver<FieldValues, any> | undefined;
  children: ReactNode | ((formMethods: UseFormReturn) => ReactNode);
  validateOn?: 'all' | 'onBlur' | 'onChange' | 'onSubmit' | 'onTouched';
  reValidateMode?: 'onBlur' | 'onChange' | 'onSubmit';
  shouldUseNativeValidation?: boolean;
};

export default function CustomForm({
  defaultValues,
  shouldUseNativeValidation = false,
  validateOn: mode = 'onBlur',
  reValidateMode = 'onSubmit',
  disabled,
  children,
  onSubmit,
  values,
  resolver,
  ...formProps
}: CustomFormProps) {
  const { ...formMethods } = useForm({
    shouldUseNativeValidation,
    defaultValues,
    values,
    disabled,
    resolver,
    reValidateMode,
    mode,
  });

  const renderedChildren =
    typeof children === 'function' ? children(formMethods) : children;

  return (
    <FormProvider {...formMethods}>
      <Box
        {...formProps}
        component="form"
        onSubmit={formMethods.handleSubmit(onSubmit)}
      >
        {renderedChildren}
      </Box>
    </FormProvider>
  );
}
