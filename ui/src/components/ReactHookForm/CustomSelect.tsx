'use client';
import { Controller, useFormContext } from 'react-hook-form';

import {
  CircularProgress,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  SelectProps,
} from '@mui/material';

type ICustomSelectProps = Omit<SelectProps, 'name'> & {
  name: string;
  keepValidationOnChange?: boolean;
  loading?: boolean;
};

const CustomSelect = (props: ICustomSelectProps) => {
  const {
    name,
    label,
    children,
    variant = 'standard',
    onChange,
    loading,
    keepValidationOnChange,
    defaultValue,
    ...selectProps
  } = props;
  const { control, clearErrors } = useFormContext();

  const labelId = `${name}-label`;

  return (
    <FormControl fullWidth={selectProps.fullWidth} variant={variant}>
      <InputLabel id={labelId}>{label}</InputLabel>
      <Controller
        name={name}
        control={control}
        defaultValue={defaultValue}
        render={({ field, fieldState: { error } }) => (
          <>
            <Select
              {...selectProps}
              {...field}
              onChange={(e, child) => {
                if (!keepValidationOnChange) clearErrors(name);
                onChange?.(e, child);
                field.onChange(e);
              }}
              labelId={labelId}
              label={label}
              error={!!error}
            >
              {loading && (
                <MenuItem value="" sx={{ justifyContent: 'center' }} disabled>
                  <CircularProgress size={16} />
                </MenuItem>
              )}
              {children}
            </Select>
            <FormHelperText error>{error?.message}</FormHelperText>
          </>
        )}
      />
    </FormControl>
  );
};
export default CustomSelect;
