import { useController, useFormContext } from 'react-hook-form';
import {
  CountryData,
  defaultCountries,
  usePhoneInput,
} from 'react-international-phone';

import { TextField, TextFieldProps } from '@mui/material';

type CustomFormPhoneInputProps = Omit<TextFieldProps, 'name' | 'value'> & {
  name: string;
  keepValidationOnChange?: boolean;
  countries: CountryData[];
};

type PhoneChangeData = {
  phone: string;
  inputValue: string;
};

export default function CustomFormPhoneInput(props: CustomFormPhoneInputProps) {
  const {
    keepValidationOnChange = false,
    required = false,
    onChange,
    onBlur,
    name,
    variant = 'standard',
    countries = defaultCountries,
    ...inputProps
  } = props;

  const { control, clearErrors } = useFormContext();
  const { field, fieldState } = useController({
    name,
    control,
    rules: { required },
  });

  const handlePhoneChange = ({ phone, inputValue }: PhoneChangeData) => {
    if (phone === field.value) return;
    field.onChange(!!inputValue ? phone : '');
  };

  const { handlePhoneValueChange, inputRef, inputValue } = usePhoneInput({
    defaultCountry: 'br',
    disableDialCodeAndPrefix: true,
    countries: countries,
    onChange: handlePhoneChange,
    value: field.value || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handlePhoneValueChange(e);
    onChange?.(e);

    if (!keepValidationOnChange) clearErrors(name);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    field.onBlur();
    onBlur?.(e);
  };

  return (
    <TextField
      required={required}
      {...inputProps}
      {...field}
      variant={variant}
      value={inputValue}
      inputRef={inputRef}
      onChange={handleChange}
      onBlur={handleBlur}
      error={!!fieldState.error}
      helperText={fieldState.error?.message as string}
    />
  );
}
