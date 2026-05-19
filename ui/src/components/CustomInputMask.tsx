'use client';

import { TextField, TextFieldProps } from '@mui/material';
import { useMask, Replacement, MaskOptions, format } from '@react-input/mask';

type CustomInputMaskProps = Omit<TextFieldProps, 'value'> & {
  mask: MaskOptions['mask'];
  replacement?: string | Replacement;
  value?: string | null | undefined;
};

export default function CustomInputMask(props: CustomInputMaskProps) {
  const {
    value = '',
    mask = '',
    replacement = { _: /\d/ },
    ...inputProps
  } = props;

  const options = { mask, replacement };
  const inputRef = useMask(options);

  const formattedValue = format(value ?? '', options);

  return (
    <TextField {...inputProps} inputRef={inputRef} value={formattedValue} />
  );
}

export type { CustomInputMaskProps };
