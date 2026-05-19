'use client';
import { ChangeEvent } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import {
  RadioGroup,
  FormControlLabel,
  Radio,
  RadioGroupProps,
} from '@mui/material';

type CustomRadioProps = Omit<RadioGroupProps, 'name' | 'required'> & {
  name: string;
  required?: boolean | string;
  options: { label: string; value: boolean }[];
  disabled?: boolean;
};

export default function CustomRadio(props: CustomRadioProps) {
  const {
    required = false,
    onChange,
    onBlur,
    name,
    options,
    defaultValue = '',
    disabled = false,
    ...radioGroupProps
  } = props;
  const { control, clearErrors } = useFormContext();

  const handleChange = async (
    event: ChangeEvent<HTMLInputElement>,
    value: string,
  ) => {
    onChange?.(event, value);
    clearErrors(name);
  };

  return (
    <Controller
      name={name}
      control={control}
      defaultValue={defaultValue}
      rules={{ required: required }}
      render={({ field }) => (
        <RadioGroup
          {...radioGroupProps}
          {...field}
          key={name}
          onChange={(event, value) => {
            field.onChange(value === 'true');
            handleChange(event, value);
          }}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
          name={name}
          sx={{ flexDirection: 'row', gap: 2 }}
        >
          {options.map((option) => (
            <FormControlLabel
              key={String(option.value)}
              value={String(option.value)}
              control={<Radio disabled={disabled} />}
              label={option.label}
              disabled={disabled}
              sx={{ '& .MuiFormControlLabel-label': { fontSize: 12 } }}
            />
          ))}
        </RadioGroup>
      )}
    />
  );
}
