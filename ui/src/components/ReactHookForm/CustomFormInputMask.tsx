'use client';
import { Controller, useFormContext } from 'react-hook-form';

import CustomInputMask, {
  CustomInputMaskProps,
} from '@/components/CustomInputMask';

type CustomFormInputMaskProps = Omit<
  CustomInputMaskProps,
  'name' | 'required'
> & {
  name: string;
  required?: boolean | string;
  keepValidationOnChange?: boolean;
};

export default function CustomFormInputMask(props: CustomFormInputMaskProps) {
  const {
    keepValidationOnChange = false,
    required = false,
    onChange,
    onBlur,
    name,
    variant = 'standard',
    ...textFieldProps
  } = props;
  const { control, formState, clearErrors } = useFormContext();

  return (
    <Controller
      control={control}
      name={name}
      rules={{ required }}
      render={({ field }) => (
        <CustomInputMask
          {...textFieldProps}
          {...field}
          value={field.value || ''}
          onBlur={(e) => {
            field.onBlur();
            onBlur?.(e);
          }}
          onChange={(e) => {
            if (!keepValidationOnChange) clearErrors(name);
            field.onChange(e);
            onChange?.(e);
          }}
          key={name}
          required={!!required}
          variant={variant}
          error={!!formState.errors[name]}
          helperText={formState.errors[name]?.message as string}
        />
      )}
    />
  );
}
