'use client';
import { ChangeEvent } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { TextField, TextFieldProps } from '@mui/material';

type CustomTextFieldProps = Omit<TextFieldProps, 'name' | 'required'> & {
  name: string;
  required?: boolean | string;
  keepValidationOnChange?: boolean;
  /** Restrict input to positive integers only (digits 0-9) */
  numbersOnly?: boolean;
};

export default function CustomTextField(props: CustomTextFieldProps) {
  const {
    keepValidationOnChange = false,
    required = false,
    onChange,
    onBlur,
    name,
    slotProps,
    defaultValue = '',
    variant = 'standard',
    helperText,
    numbersOnly = false,
    ...textFieldProps
  } = props;

  const { control, clearErrors } = useFormContext();

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    let value = event.target.value;

    if (numbersOnly) {
      // Keep only digits 0-9
      let sanitized = value.replace(/[^0-9]/g, '');

      // Optional: Prevent leading zeros (e.g., 00123 → 123)
      // Remove this block if you want to allow leading zeros
      if (sanitized.length > 1) {
        sanitized = sanitized.replace(/^0+/, '');
      }

      // If everything was removed (e.g., user deleted all), allow empty temporarily
      // but react-hook-form will handle it as '' or you can default to '0' if preferred
      if (sanitized === '' && value !== '') {
        // Allow clearing the field
      } else if (sanitized === '') {
        sanitized = ''; // keep empty
      }

      event.target.value = sanitized;
    }

    onChange?.(event);
    if (!keepValidationOnChange) clearErrors(name);
  };

  return (
    <Controller
      name={name}
      control={control}
      defaultValue={defaultValue}
      rules={{ required: required }}
      render={({ field, fieldState: { error } }) => (
        <TextField
          {...textFieldProps}
          {...field}
          value={field.value ?? ''}
          id={name}
          key={name}
          // Use 'text' to have full control; 'number' would allow decimals and e/- notation
          type={numbersOnly ? 'text' : textFieldProps.type}
          inputMode={numbersOnly ? 'numeric' : undefined} // Best mobile keyboard for digits
          onChange={(
            event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
          ) => {
            handleChange(event);
            field.onChange(event);
          }}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
          name={name}
          variant={variant}
          error={!!error}
          helperText={(error?.message as string) || helperText}
          required={!!required}
          slotProps={{
            ...slotProps,
            inputLabel: { shrink: !!field.value, ...slotProps?.inputLabel },
          }}
        />
      )}
    />
  );
}

export type { CustomTextFieldProps };
