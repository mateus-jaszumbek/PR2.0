'use client';

import { useEffect, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IPlanSubscription, IPlan, BillingInterval } from '@/types/api/plans';
import {
  baseCurrencySlotProps,
  installmentsPerInterval,
  TRIAL_PLAN_CODE,
} from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Today } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  MenuItem,
  SelectChangeEvent,
  TextField,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';

interface EditPlanInfoProps {
  planSubscription: IPlanSubscription | null;
  onCancel: () => void;
}

type PlansState = { isFetching: boolean; list: IPlan[] };

const EditPlanInfo = ({ onCancel, planSubscription }: EditPlanInfoProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const {
    control,
    formState: { isSubmitting },
    watch,
    getValues,
    clearErrors,
    setValue,
    reset,
    trigger,
  } = useFormContext();
  const [plansSelect, setPlansSelect] = useState<PlansState>({
    isFetching: false,
    list: planSubscription?.plan ? [planSubscription.plan] : [],
  });

  const formatMicroCurrency = (value: number) => {
    return new Intl.NumberFormat(user?.language_preference, {
      style: 'currency',
      currency: 'BRL',
    }).format(value / 1000000);
  };

  const [currentPlanId, valueMicros, billingInterval, totalDiscount] = watch([
    'plan',
    'total_amount_micros',
    'billing_interval',
    'total_discount_micros',
  ]);

  const getInstallmentAmount = (installment: number) => {
    return (valueMicros - totalDiscount) / installment;
  };

  const periodLabels = {
    [BillingInterval.MONTHLY]: t('Mensal'),
    [BillingInterval.QUARTERLY]: t('Trimestral'),
    [BillingInterval.SEMIANNUALLY]: t('Semestral'),
    [BillingInterval.ANNUALLY]: t('Anual'),
  };

  const selectedPlan = plansSelect.list.find((p) => p.id === currentPlanId);
  const isTrialPlan = selectedPlan?.code === TRIAL_PLAN_CODE;

  const fallbackPeriod = {
    id: 0,
    value: BillingInterval.MONTHLY,
    label: periodLabels[BillingInterval.MONTHLY],
  };

  const planPeriods = selectedPlan?.pricings.map(
    ({ id, billing_interval: value }) => {
      return { value, label: periodLabels[value], id };
    },
  ) || [fallbackPeriod];

  const installments = Array.from({
    length: installmentsPerInterval[billingInterval as BillingInterval] || 1,
  }).map((_, i) => ({
    label: `${i + 1} x ${formatMicroCurrency(getInstallmentAmount(i + 1))}`,
    value: i + 1,
  }));

  const handleOpenPlansSelect = async () => {
    if (plansSelect.list.some(({ id }) => id !== planSubscription?.plan?.id))
      return;

    setPlansSelect((prev) => ({ ...prev, isFetching: true }));
    const [plans, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IPlan[]>('/api/plans/');
      return data;
    }).finally(() =>
      setPlansSelect((prev) => ({ ...prev, isFetching: false })),
    );

    if (error) {
      Toast('error', error.message);
      return;
    }

    setPlansSelect((prev) => ({ ...prev, list: plans }));
  };

  const handleChangePeriod = (event: SelectChangeEvent<unknown>) => {
    const interval = event.target.value as BillingInterval;
    const installments = getValues('installments_count') as number;

    if (installmentsPerInterval[interval] < installments) {
      setValue('installments_count', 1);
    }
  };

  const totalPlanAmount = valueMicros - totalDiscount;

  const handleCancel = () => {
    onCancel();
    reset();
  };

  const handleChangePlan = (event: SelectChangeEvent<unknown>) => {
    const planId = event.target.value as number;
    const clickedPlan = plansSelect.list.find(({ id }) => id === planId)!;

    const hasCurrentInterval = clickedPlan.pricings.some(
      (plan) => plan.billing_interval === billingInterval,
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

  useEffect(() => {
    if (totalDiscount > valueMicros) {
      Toast('error', t('O desconto não pode ser maior que o valor do plano'));
      setValue('total_discount_micros', valueMicros);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalDiscount, valueMicros]);

  useEffect(() => {
    const currentPlanPricing = selectedPlan?.pricings.find(
      ({ billing_interval }) => billing_interval === billingInterval,
    );
    const totalAmount = currentPlanPricing?.total_amount_micros || 0;

    setValue('total_amount_micros', totalAmount);
    setValue('plan_pricing', currentPlanPricing?.id);

    if (selectedPlan?.name !== getValues('plan_name')) {
      setValue('plan_name', selectedPlan?.name);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [billingInterval, selectedPlan?.id]);

  return (
    <>
      <CustomSelect
        name="plan"
        label={t('Plano')}
        onOpen={handleOpenPlansSelect}
        onChange={handleChangePlan}
      >
        {plansSelect.isFetching && (
          <MenuItem value="" sx={{ justifyContent: 'center' }} disabled>
            <CircularProgress size={24} />
          </MenuItem>
        )}

        {plansSelect.list.map((plan) => (
          <MenuItem
            key={plan.id}
            value={plan.id}
            sx={[plansSelect.isFetching && { display: 'none' }]}
          >
            {plan.name}
          </MenuItem>
        ))}
      </CustomSelect>

      <CustomSelect
        name="billing_interval"
        label={t('Período')}
        onChange={handleChangePeriod}
      >
        {planPeriods.map(({ value, label, id }) => (
          <MenuItem key={id} value={value}>
            {label}
          </MenuItem>
        ))}
      </CustomSelect>

      <Controller
        control={control}
        name="valid_until"
        render={({ field, fieldState }) => (
          <DatePicker
            {...field}
            onChange={(date) => {
              field.onChange(date);
              clearErrors('valid_until');
            }}
            label={t('Validade do plano')}
            slots={{ openPickerIcon: () => <Today fontSize="small" /> }}
            slotProps={{
              desktopPaper: {
                sx: { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)' },
              },
              field: { clearable: true },
              textField: {
                fullWidth: true,
                variant: 'standard',
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
                onBlur: () => trigger('valid_until'),
              },
              openPickerButton: { size: 'small' },
            }}
            sx={{ width: '100%' }}
            disablePast
          />
        )}
      />

      <CustomTextField
        name="total_amount_micros"
        label={t('Valor do plano')}
        slotProps={baseCurrencySlotProps}
        disabled
        fullWidth
      />

      <CustomTextField
        name="total_discount_micros"
        label={t('Desconto')}
        slotProps={baseCurrencySlotProps}
        disabled={isTrialPlan}
        fullWidth
      />

      <CustomSelect
        name="installments_count"
        label={t('Parcelas')}
        disabled={isTrialPlan}
      >
        {installments.map(({ label, value }) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </CustomSelect>

      <TextField
        variant="standard"
        label={t('Valor total')}
        slotProps={baseCurrencySlotProps}
        value={totalPlanAmount}
        disabled
        fullWidth
      />

      <Box
        sx={{
          mt: 2,
          display: 'flex',
          flexDirection: {
            xs: 'column-reverse',
            sm: 'row-reverse',
            md: 'column',
          },
          gap: 1.5,
          width: '100%',
          position: { xs: 'fixed', md: 'static' },
          bottom: 0,
          left: 0,
          p: { xs: '16px 32px', md: 0 },
          boxShadow: { xs: '0px 0px 4px 0px #00000040', md: 'none' },
          backgroundColor: 'background.paper',
        }}
      >
        <Button
          type="submit"
          loading={isSubmitting}
          sx={{ textTransform: 'none' }}
          variant="contained"
          fullWidth
        >
          {t('Atualizar')}
        </Button>

        <Button
          onClick={handleCancel}
          sx={{ textTransform: 'none' }}
          variant="outlined"
          fullWidth
        >
          {t('Cancelar')}
        </Button>
      </Box>
    </>
  );
};

export default EditPlanInfo;
