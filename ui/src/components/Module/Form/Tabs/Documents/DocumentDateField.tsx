import { ComponentProps, ReactNode } from 'react';

import { MobileDatePicker } from '@mui/x-date-pickers';

interface IDocumentDateFieldProps
  extends ComponentProps<typeof MobileDatePicker> {
  hiddenBackground?: boolean;
  error?: boolean;
  helperText?: ReactNode;
}

const DocumentDateField = (props: IDocumentDateFieldProps) => {
  const { sx, hiddenBackground, helperText, error, ...rest } = props;

  const backgroundStyle = { backgroundColor: '#F2F2F2', borderRadius: '100px' };

  return (
    <MobileDatePicker
      {...rest}
      slotProps={{ textField: { helperText } }}
      sx={{
        '& .MuiOutlinedInput-notchedOutline': { border: 'none !important' },
        '& .MuiInputBase-root': { fontSize: '14px', p: 0 },
        '& .MuiFormHelperText-root': {
          textAlign: 'center',
          color: error ? 'error.main' : 'text.primary',
        },
        '& .MuiInputBase-input': {
          ...(!hiddenBackground && backgroundStyle),
          textAlign: 'center',
          minWidth: '11ch',
          border: 'none !important',
          color: 'text.primary',
          py: 0.5,
          px: 1.5,
          '&::placeholder': { color: 'text.primary', opacity: 1 },
        },
        ...sx,
      }}
    />
  );
};

export default DocumentDateField;
