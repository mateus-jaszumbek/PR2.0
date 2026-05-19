'use client';

import { ChangeEvent, FocusEvent } from 'react';
import { useController, useFormContext } from 'react-hook-form';

import {
  Checkbox,
  CheckboxProps,
  FormControlLabel,
  FormControlLabelProps,
} from '@mui/material';

type CustomCheckboxProps = CheckboxProps &
  Pick<FormControlLabelProps, 'label' | 'required' | 'disabled'> & {
    name: string;
  };

export default function CustomCheckbox(props: CustomCheckboxProps) {
  const { name, onChange, onBlur, label, required, disabled, value } = props;

  const formControlProps = { label, required, disabled };

  const { control } = useFormContext();
  const { field } = useController({
    name,
    control,
    disabled,
    rules: { required, value },
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    field.onChange(e.target.checked);
    onChange?.(e, e.target.checked);
  };

  const handleBlur = (e: FocusEvent<HTMLButtonElement>) => {
    field.onBlur();
    onBlur?.(e);
  };

  return (
    <FormControlLabel
      slotProps={{ typography: { variant: 'caption' } }}
      {...formControlProps}
      checked={field.value}
      control={
        <Checkbox
          {...field}
          checked={field.value}
          onChange={handleChange}
          onBlur={handleBlur}
        />
      }
    />
  );
}
