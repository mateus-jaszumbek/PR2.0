import { useEffect, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { BillingInterval, IPlan } from '@/types/api/plans';
import {
  baseCurrencySlotProps,
  installmentsPerInterval,
  TRIAL_PLAN_CODE,
  withCustomBRCellPhoneOnlyCountry,
} from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import {
  CircularProgress,
  MenuItem,
  SelectChangeEvent,
  TextField,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker } from '@mui/x-date-pickers';

type PlanSelectState = {
  isFetching: boolean;
  plansList: IPlan[];
};

interface RegistrationInviteFormFieldsProps {
  defaultPlan?: IPlan;
}

const RegistrationInviteFormFields = ({
  defaultPlan,
}: RegistrationInviteFormFieldsProps) => {
  const { t } = useTranslation();
  const { control, getValues, setValue, clearErrors, trigger, watch } =
    useFormContext();
  const [
    currentPlanId,
    totalDiscountMicros,
    currentInstallments,
    planBillingInterval,
  ] = watch([
    'plan',
    'total_discount_micros',
    'installments_count',
    'billing_interval',
  ]);
  const [planSelect, setPlanSelect] = useState<PlanSelectState>({
    isFetching: false,
    plansList: [],
  });

  const installments = Array.from({
    length:
      installmentsPerInterval[planBillingInterval as BillingInterval] || 1,
  }).map((_, i) => i + 1);

  const handleOpenPlansSelect = async () => {
    if (!planSelect.plansList.every((plan) => plan.id === defaultPlan?.id))
      return;

    setPlanSelect((prev) => ({ ...prev, isFetching: true }));
    const [plans, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IPlan[]>('/api/plans/');
      return data;
    }).finally(() => setPlanSelect((prev) => ({ ...prev, isFetching: false })));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setPlanSelect((prev) => ({ ...prev, plansList: plans }));
  };

  const handleChangeInterval = (event: SelectChangeEvent<unknown>) => {
    const interval = event.target.value as BillingInterval;
    const installments = getValues('installments_count') as number;

    if (installmentsPerInterval[interval] < installments) {
      setValue('installments_count', 1);
    }
  };

  const intervalLabels = {
    [BillingInterval.MONTHLY]: t('Mensal'),
    [BillingInterval.QUARTERLY]: t('Trimestral'),
    [BillingInterval.SEMIANNUALLY]: t('Semestral'),
    [BillingInterval.ANNUALLY]: t('Anual'),
  };

  const currentPlan = planSelect.plansList.find(
    ({ id }) => id === currentPlanId,
  );

  const isTrialPlan = currentPlan?.code === TRIAL_PLAN_CODE;

  const billingIntervals =
    currentPlan?.pricings.map(({ billing_interval }) => ({
      value: billing_interval,
      label: intervalLabels[billing_interval],
    })) || [];

  const handleChangePlan = (event: SelectChangeEvent<unknown>) => {
    const planId = event.target.value as number;
    const clickedPlan = planSelect.plansList.find(({ id }) => id === planId)!;

    const hasCurrentInterval = clickedPlan.pricings.some(
      ({ billing_interval }) => billing_interval === planBillingInterval,
    );

    if (!hasCurrentInterval) {
      const newPricing = clickedPlan.pricings[0];
      setValue('billing_interval', newPricing?.billing_interval || '');

      const isCurrentInstallmentAllowedInNewInterval =
        (installmentsPerInterval[newPricing?.billing_interval] || 0) >=
        Number(getValues('installments_count'));

      if (!isCurrentInstallmentAllowedInNewInterval) {
        setValue('installments_count', 1);
      }
    }
  };

  const planValue =
    currentPlan?.pricings.find(
      ({ billing_interval }) => billing_interval === planBillingInterval,
    )?.total_amount_micros || 0;

  const planValueDiscounted = planValue - totalDiscountMicros;
  const unitInstallmentsMicros = planValueDiscounted / currentInstallments;

  useEffect(() => {
    if (totalDiscountMicros > planValue) {
      Toast('error', t('O desconto não pode ser maior que o valor do plano'));
      setValue('total_discount_micros', planValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalDiscountMicros, planValue]);

  useEffect(() => {
    if (defaultPlan) {
      setPlanSelect({ ...planSelect, plansList: [defaultPlan] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultPlan]);

  return (
    <Grid container spacing={4} rowGap={{ md: 2, lg: 4, xl: 8 }}>
      <Grid size={{ xs: 12, md: 6 }}>
        <CustomSelect
          name="plan"
          label={t('Plano')}
          onOpen={handleOpenPlansSelect}
          onChange={handleChangePlan}
          fullWidth
        >
          {planSelect.isFetching && (
            <MenuItem value="" sx={{ justifyContent: 'center' }} disabled>
              <CircularProgress size={16} />
            </MenuItem>
          )}

          {planSelect.plansList.map((plan) => (
            <MenuItem
              key={plan.id}
              value={plan.id}
              sx={[planSelect.isFetching && { display: 'none' }]}
            >
              {plan.name}
            </MenuItem>
          ))}
        </CustomSelect>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <CustomSelect
          name="billing_interval"
          label={t('Período')}
          onChange={handleChangeInterval}
          fullWidth
        >
          {billingIntervals.map((period) => (
            <MenuItem key={period.value} value={period.value}>
              {period.label}
            </MenuItem>
          ))}
        </CustomSelect>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <TextField
          variant="standard"
          label={t('Valor do plano')}
          value={planValue}
          slotProps={baseCurrencySlotProps}
          disabled
          fullWidth
        />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <CustomTextField
          name="total_discount_micros"
          label={t('Desconto')}
          slotProps={baseCurrencySlotProps}
          disabled={isTrialPlan}
          fullWidth
        />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <TextField
          label={t('Valor total')}
          value={planValueDiscounted}
          slotProps={baseCurrencySlotProps}
          variant="standard"
          disabled
          fullWidth
        />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <CustomSelect
          name="installments_count"
          label={t('Parcelas')}
          disabled={isTrialPlan}
          fullWidth
        >
          {installments.map((installment) => (
            <MenuItem key={installment} value={installment}>
              {installment}
            </MenuItem>
          ))}
        </CustomSelect>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <TextField
          label={t('Valor da parcela')}
          value={unitInstallmentsMicros}
          slotProps={baseCurrencySlotProps}
          variant="standard"
          disabled
          fullWidth
        />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Controller
          name="valid_until"
          control={control}
          render={({ field, fieldState }) => (
            <DatePicker
              {...field}
              onChange={(date) => {
                field.onChange(date);
                clearErrors('valid_until');
              }}
              label={t('Validade do plano')}
              disablePast
              slotProps={{
                desktopPaper: {
                  sx: { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)' },
                },
                inputAdornment: { position: 'end', sx: { pr: 1 } },
                openPickerIcon: { sx: { fontSize: 18 } },
                field: { clearable: true },
                textField: {
                  fullWidth: true,
                  variant: 'standard',
                  error: !!fieldState.error,
                  helperText: fieldState.error?.message,
                  onBlur: () => trigger('valid_until'),
                },
              }}
            />
          )}
        />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <CustomTextField name="name" label={t('Cliente')} fullWidth />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <CustomTextField name="email" label={t('E-mail')} fullWidth />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <CustomFormPhoneInput
          name="phone"
          label={t('Celular')}
          countries={withCustomBRCellPhoneOnlyCountry}
          fullWidth
        />
      </Grid>
    </Grid>
  );
};

export default RegistrationInviteFormFields;
