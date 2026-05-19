'use client';

import React, { ChangeEvent, memo, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import CustomInputMask from '@/components/CustomInputMask';
import CustomPhoneInput from '@/components/CustomPhoneInput';
import {
  DynamicFieldOption,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import { stringToKebabCase } from '@/utils';
import {
  baseCurrencySlotProps,
  inputCnpjMask,
  inputCpfMask,
  integerOnlySlotProps,
  decimalOnlySlotProps,
} from '@/utils/constants';
import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  TextFieldProps,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker, DateTimePicker, TimePicker } from '@mui/x-date-pickers';

interface IDynamicFieldProps
  extends Omit<TextFieldProps, 'onChange' | 'value' | 'name'> {
  dynamicField: DynamicFieldOption;
  value?: string | number | boolean | null;
  helperText?: string;
  error?: boolean;
  onChange?: (value: string | null) => void;
}

const boxShadow = '0px 0px 10px rgba(0, 0, 0, 0.2)';

const DynamicField = (props: IDynamicFieldProps) => {
  const { t } = useTranslation();
  const {
    dynamicField,
    helperText,
    error = false,
    onChange,
    value,
    ...restProps
  } = props;

  const { name, is_required, max_length, select_options = [] } = dynamicField;

  const textFieldProps: Partial<TextFieldProps> = {
    fullWidth: true,
    variant: 'standard',
    error,
    helperText,
    name,
    label: is_required ? `${name} *` : name,
  };

  const commonTextProps: TextFieldProps = {
    ...restProps,
    ...textFieldProps,
    value: value ?? '',
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange?.(e.target.value),
  };

  const renderPicker = (
    Picker: typeof DatePicker | typeof DateTimePicker | typeof TimePicker,
    pickerValue: Date | null,
    handle: (date: Date | null) => void,
  ) => (
    <Picker
      value={pickerValue}
      onChange={(dt) => {
        if (dt instanceof Date && !isNaN(dt.getTime())) {
          return handle?.(dt);
        }
        handle?.(null);
      }}
      slotProps={{
        desktopPaper: { sx: { boxShadow } },
        inputAdornment: { position: 'end', sx: { pr: 1 } },
        openPickerIcon: { sx: { fontSize: 18 } },
        textField: textFieldProps,
      }}
    />
  );

  const renderField = () => {
    const fields: Record<DynamicFieldTypeEnum, ReactNode> = {
      [DynamicFieldTypeEnum.Text]: <TextField {...commonTextProps} />,
      [DynamicFieldTypeEnum.Date]: (() => {
        const datePart = value ? String(value).split('T')[0] : undefined;
        return renderPicker(
          DatePicker,
          datePart ? new Date(`${datePart}T00:00:00`) : null,
          (d) => onChange?.(d?.toISOString().slice(0, 10) ?? null),
        );
      })(),
      [DynamicFieldTypeEnum.Datetime]: renderPicker(
        DateTimePicker,
        value ? new Date(value as string) : null,
        (d) => onChange?.(d?.toISOString() ?? null),
      ),
      [DynamicFieldTypeEnum.Time]: renderPicker(
        TimePicker,
        value ? new Date(`1970-01-01T${value as string}`) : null,
        (d) => onChange?.(d?.toTimeString().split(' ')[0] ?? null),
      ),
      [DynamicFieldTypeEnum.Checkbox]: (
        <FormControl error={error} component="fieldset" variant="standard">
          <FormControlLabel
            label={is_required ? `${name} *` : name}
            control={
              <Checkbox
                name={name}
                checked={value === 'true'}
                onChange={(e) => onChange?.(String(e.target.checked))}
              />
            }
          />
          {helperText && (
            <FormHelperText sx={{ m: 0 }}>{helperText}</FormHelperText>
          )}
        </FormControl>
      ),
      [DynamicFieldTypeEnum.Boolean]: (
        <FormControl fullWidth error={error}>
          <FormControlLabel
            {...(error && { color: 'error.main' })}
            label={is_required ? `${name} *` : name}
            control={
              <Switch
                name={name}
                checked={value === 'true'}
                onChange={(e) => onChange?.(String(e.target.checked))}
              />
            }
          />

          {helperText && (
            <FormHelperText color="error">{helperText}</FormHelperText>
          )}
        </FormControl>
      ),
      [DynamicFieldTypeEnum.Currency]: (
        <TextField
          {...commonTextProps}
          value={value ?? ''}
          slotProps={{
            ...commonTextProps.slotProps,
            ...baseCurrencySlotProps,
            input: {
              ...commonTextProps.slotProps?.input,
              ...baseCurrencySlotProps.input,
            },
          }}
        />
      ),
      [DynamicFieldTypeEnum.CPF]: (
        <CustomInputMask
          mask={inputCpfMask}
          {...commonTextProps}
          value={String(value ?? '')}
          slotProps={{ htmlInput: { maxLength: max_length } }}
          label={is_required ? `${name} *` : name}
          onChange={(e) => onChange?.(e.target.value)}
        />
      ),
      [DynamicFieldTypeEnum.CNPJ]: (
        <CustomInputMask
          mask={inputCnpjMask}
          {...commonTextProps}
          value={String(value ?? '')}
          slotProps={{ htmlInput: { maxLength: max_length } }}
          label={is_required ? `${name} *` : name}
          onChange={(e) => onChange?.(e.target.value)}
        />
      ),
      [DynamicFieldTypeEnum.Phone]: (
        <CustomPhoneInput
          {...commonTextProps}
          value={String(value ?? '')}
          slotProps={{ htmlInput: { maxLength: max_length } }}
          label={is_required ? `${name} *` : name}
          onChange={(phone) => onChange?.(phone)}
        />
      ),
      [DynamicFieldTypeEnum.Select]: (
        <FormControl fullWidth error={error}>
          <InputLabel id={stringToKebabCase(name)}>{name}</InputLabel>
          <Select
            name={name}
            labelId={stringToKebabCase(name)}
            label={is_required ? `${name} *` : name}
            variant="standard"
            fullWidth
            value={value ?? ''}
            onChange={(e) => onChange?.(String(e.target.value))}
          >
            {(select_options?.length || 0) === 0 && (
              <MenuItem sx={{ fontStyle: 'italic' }} disabled>
                {t('Nenhuma opção cadastrada')}
              </MenuItem>
            )}
            {select_options?.map((opt) => (
              <MenuItem key={opt} value={opt}>
                {opt}
              </MenuItem>
            ))}
          </Select>

          {helperText && (
            <FormHelperText color="error">{helperText}</FormHelperText>
          )}
        </FormControl>
      ),
      [DynamicFieldTypeEnum.Integer]: (
        <TextField
          {...commonTextProps}
          slotProps={{
            ...commonTextProps.slotProps,
            ...integerOnlySlotProps,
            input: {
              ...commonTextProps.slotProps?.input,
              ...integerOnlySlotProps.input,
            },
          }}
        />
      ),
      [DynamicFieldTypeEnum.Decimal]: (
        <TextField
          {...commonTextProps}
          slotProps={{
            ...commonTextProps.slotProps,
            ...decimalOnlySlotProps,
            input: {
              ...commonTextProps.slotProps?.input,
              ...decimalOnlySlotProps.input,
            },
          }}
        />
      ),
      [DynamicFieldTypeEnum.Email]: (
        <TextField
          {...commonTextProps}
          slotProps={{ htmlInput: { maxLength: max_length } }}
        />
      ),
      [DynamicFieldTypeEnum.Document]: null,
    };

    return fields[dynamicField.type as DynamicFieldTypeEnum] || null;
  };

  return (
    <Grid sx={{ pt: 1 }} size={{ xs: 12, md: dynamicField.columns_count * 4 }}>
      {renderField()}
    </Grid>
  );
};

export default memo(DynamicField);
