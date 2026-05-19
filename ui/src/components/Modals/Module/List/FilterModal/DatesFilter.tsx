'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Today } from '@mui/icons-material';
import Grid from '@mui/material/Grid2';
import {
  DatePicker,
  DatePickerProps,
  DateValidationError,
  PickerChangeHandlerContext,
  PickerValidDate,
} from '@mui/x-date-pickers';

const ModuleDatesFilter = () => {
  const { t } = useTranslation();
  const { watch } = useFormContext();

  const initialDate = watch('created_at__gte');
  const endDate = watch('created_at__lte');

  const minDateForEnd =
    initialDate && !isNaN(new Date(initialDate).valueOf())
      ? new Date(initialDate)
      : undefined;

  const maxDateForInitial =
    endDate && !isNaN(new Date(endDate).valueOf())
      ? new Date(endDate)
      : new Date();

  return (
    <Grid container columns={12} spacing={2.5}>
      <Grid size={6}>
        <CustomFormDatePicker
          name="created_at__gte"
          label={t('Período inicial')}
          maxDate={maxDateForInitial}
        />
      </Grid>

      <Grid size={6}>
        <CustomFormDatePicker
          name="created_at__lte"
          label={t('Período final')}
          minDate={minDateForEnd}
          maxDate={new Date()}
        />
      </Grid>
    </Grid>
  );
};

type CustomFormDatePickerProps<
  TDate extends PickerValidDate,
  TEnableAccessibleFieldDOMStructure extends boolean = false,
> = { name: string } & DatePickerProps<
  TDate,
  TEnableAccessibleFieldDOMStructure
>;

export function CustomFormDatePicker<
  TDate extends PickerValidDate,
  TEnableAccessibleFieldDOMStructure extends boolean = false,
>(props: CustomFormDatePickerProps<TDate, TEnableAccessibleFieldDOMStructure>) {
  const { name, onChange: propOnChange, ...restProps } = props;
  const { control, trigger, clearErrors } = useFormContext();

  const handleChange = (onChange: (...event: any[]) => void, name: string) => {
    return async (
      date: TDate | null,
      ctx: PickerChangeHandlerContext<DateValidationError>,
    ) => {
      clearErrors(name);
      onChange(date);
      propOnChange?.(date, ctx);
    };
  };

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState, formState: { isSubmitted } }) => (
        <DatePicker
          {...restProps}
          {...field}
          onChange={handleChange(field.onChange, field.name)}
          slots={{ openPickerIcon: () => <Today fontSize="small" /> }}
          slotProps={{
            ...restProps.slotProps,
            desktopPaper: {
              ...restProps.slotProps?.desktopPaper,
              sx: {
                boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)',
              },
            },
            field: { clearable: true },
            textField: {
              ...restProps.slotProps?.textField,
              fullWidth: true,
              variant: 'standard',
              error: !!fieldState.error,
              helperText: isSubmitted && fieldState.error?.message,
              onBlur: () => trigger(field.name),
            },
            openPickerButton: {
              ...restProps.slotProps?.openPickerButton,
              size: 'small',
            },
          }}
          sx={{ ...restProps.sx, width: '100%' }}
        />
      )}
    />
  );
}

export default ModuleDatesFilter;
