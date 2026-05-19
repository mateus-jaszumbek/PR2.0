import { useState } from 'react';
import { CountryData, usePhoneInput } from 'react-international-phone';

import { withCustomBRPhoneCountry } from '@/utils/constants';
import { TextField, TextFieldProps } from '@mui/material';

type CustomPhoneInputProps = Omit<TextFieldProps, 'value' | 'onChange'> & {
  value?: string;
  onChange?: (value: string) => void;
  countries?: CountryData[];
};

type PhoneChangeData = {
  phone: string;
  inputValue: string;
};

export default function CustomPhoneInput(props: CustomPhoneInputProps) {
  const {
    value = '',
    onChange,
    countries = withCustomBRPhoneCountry,
    variant = 'standard',
    required = false,
    ...inputProps
  } = props;

  const [internalValue, setInternalValue] = useState(() => {
    if (value && !value.startsWith('+')) {
      return `+${value}`;
    }
    return value;
  });

  const handlePhoneChange = ({ phone, inputValue }: PhoneChangeData) => {
    if (phone === internalValue) return;

    const newValue = inputValue ? phone : '';
    setInternalValue(newValue);
    onChange?.(newValue);
  };

  const { handlePhoneValueChange, inputRef, inputValue } = usePhoneInput({
    defaultCountry: 'br',
    disableDialCodeAndPrefix: true,
    countries: countries,
    onChange: handlePhoneChange,
    value: internalValue,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handlePhoneValueChange(e);
  };

  return (
    <TextField
      required={required}
      {...inputProps}
      variant={variant}
      value={inputValue}
      inputRef={inputRef}
      onChange={handleChange}
    />
  );
}
