import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomCheckbox from '@/components/ReactHookForm/CustomCheckbox';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { BillingInterval, IPlan, IPlanPricing } from '@/types/api/plans';
import { baseCurrencySlotProps, integerOnlySlotProps } from '@/utils/constants';
import { getPlanFormSchema } from '@/validators/plans';
import { zodResolver } from '@hookform/resolvers/zod';
import { Add, DeleteOutline } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';

type SubmittedPlan = Pick<
  IPlan,
  | 'name'
  | 'user_quota_count'
  | 'is_user_quota_limited'
  | 'contract_quota_count'
  | 'is_contract_quota_limited'
  | 'storage_usage_quota_megabytes'
  | 'is_storage_usage_quota_limited'
  | 'email_sending_quota_count'
  | 'is_email_sending_quota_limited'
  | 'whatsapp_sending_quota_count'
  | 'is_whatsapp_sending_quota_limited'
  | 'is_analyze_module_available'
  | 'is_contract_module_available'
  | 'is_customer_portal_available'
>;

type Props = {
  initialPlan: IPlan | null;
  onCancel: () => void;
  onSubmit: (plan: SubmittedPlan) => void;
};

const PlanForm = ({ initialPlan: plan, onCancel, onSubmit }: Props) => {
  const { t } = useTranslation();

  const formInitialValues = {
    ...plan,
    pricings: plan?.pricings.length
      ? plan?.pricings
      : [{ billing_interval: BillingInterval.MONTHLY, total_amount_micros: 0 }],
    user_quota_count: String(plan?.user_quota_count || 0),
    user_quota_unlimited: !(plan?.is_user_quota_limited ?? true),
    contract_quota_count: String(plan?.contract_quota_count || 0),
    contract_quota_unlimited: !(plan?.is_contract_quota_limited ?? true),
    storage_usage_quota_megabytes: String(
      plan?.storage_usage_quota_megabytes || 0,
    ),
    storage_usage_quota_unlimited: !(
      plan?.is_storage_usage_quota_limited ?? true
    ),
    email_sending_quota_unlimited: !(
      plan?.is_email_sending_quota_limited ?? true
    ),
    whatsapp_sending_quota_unlimited: !(
      plan?.is_whatsapp_sending_quota_limited ?? true
    ),
    is_analyze_module_available: plan?.is_analyze_module_available ?? false,
    is_contract_module_available: plan?.is_contract_module_available ?? false,
    is_customer_portal_available: plan?.is_customer_portal_available ?? false,
  };

  const schema = getPlanFormSchema();

  return (
    <CustomForm
      onSubmit={(plan) => onSubmit(plan as SubmittedPlan)}
      defaultValues={formInitialValues}
      resolver={zodResolver(schema)}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        gap: 2,
      }}
    >
      {({ formState: { isSubmitting: loading } }) => (
        <>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
            <Box
              display="grid"
              gridTemplateColumns={{ xs: '1fr', sm: 'repeat(3, 1fr)' }}
            >
              <CustomTextField name="name" label={t('Nome do plano')} />
            </Box>

            <Typography fontWeight={500}>{t('Módulos disponíveis')}</Typography>
            <Box>
              <CustomCheckbox
                name="is_analyze_module_available"
                label={t('Análise')}
              />
              <CustomCheckbox
                name="is_contract_module_available"
                label={t('Contratos')}
              />
              <CustomCheckbox
                name="is_customer_portal_available"
                label={t('Portal do cliente')}
              />
            </Box>

            <Typography fontWeight={500}>
              {t('Especificações do plano')}
            </Typography>

            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <Box>
                <CustomCheckbox
                  name="email_sending_quota_unlimited"
                  label={t('Envio de e-mail')}
                />
                <CustomCheckbox
                  name="whatsapp_sending_quota_unlimited"
                  label={t('Envio de whatsapp')}
                />
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: 2,
                }}
              >
                <CustomCounterField
                  counterLabel={t('Quantidade de usuários')}
                  counterName="user_quota_count"
                  limiterLabel={t('Usuários ilimitados')}
                  limiterName="user_quota_unlimited"
                />

                <CustomCounterField
                  counterLabel={t('Quantidade de contratos (mês)')}
                  counterName="contract_quota_count"
                  limiterLabel={t('Contratos ilimitados')}
                  limiterName="contract_quota_unlimited"
                />

                <CustomCounterField
                  counterLabel={t('Quantidade de armazenamento (GB)')}
                  counterName="storage_usage_quota_megabytes"
                  limiterLabel={t('Armazenamento ilimitados')}
                  limiterName="storage_usage_quota_unlimited"
                />
              </Box>
            </Box>

            <Typography fontWeight={500}>{t('Valores por período')}</Typography>
            <PricingsField name="pricings" />
          </Box>

          <Box
            width={{ xs: '100%', sm: 'min(396px, 100%)' }}
            sx={{
              alignSelf: 'end',
              display: 'flex',
              flexDirection: { xs: 'column-reverse', sm: 'row' },
              gap: 2,
              mt: 2,
            }}
          >
            <Button onClick={onCancel} variant="outlined" fullWidth>
              {t('Cancelar')}
            </Button>

            <Button
              type="submit"
              variant="contained"
              loading={loading}
              fullWidth
            >
              {t('Salvar')}
            </Button>
          </Box>
        </>
      )}
    </CustomForm>
  );
};

type CustomCounterFieldProps = {
  counterLabel?: string;
  counterName: string;
  limiterName: string;
  limiterLabel?: string;
};

function CustomCounterField(props: CustomCounterFieldProps) {
  const { counterLabel, limiterLabel, counterName, limiterName } = props;

  const { watch, setValue } = useFormContext();

  const unlimited = watch(limiterName);

  return (
    <Box
      sx={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <CustomTextField
        name={counterName}
        label={counterLabel}
        disabled={unlimited}
        slotProps={{ ...integerOnlySlotProps }}
      />

      <CustomCheckbox
        name={limiterName}
        label={limiterLabel}
        onChange={(_, isUnlimited) => {
          if (isUnlimited) setValue(counterName, '0');
        }}
      />
    </Box>
  );
}

type PricingsFieldProps = { name: string };

function PricingsField({ name }: PricingsFieldProps) {
  const { t } = useTranslation();
  const { control, clearErrors, watch } = useFormContext();
  const pricings: Pick<IPlanPricing, 'billing_interval'>[] = useWatch({ name });
  const { fields, append, remove } = useFieldArray({ name });

  const intervalLabels = {
    [BillingInterval.MONTHLY]: t('Mensal'),
    [BillingInterval.QUARTERLY]: t('Trimestral'),
    [BillingInterval.SEMIANNUALLY]: t('Semestral'),
    [BillingInterval.ANNUALLY]: t('Anual'),
  };

  const intervals = [
    BillingInterval.MONTHLY,
    BillingInterval.QUARTERLY,
    BillingInterval.SEMIANNUALLY,
    BillingInterval.ANNUALLY,
  ];

  const nextUnselectedInterval =
    intervals.find((interval) =>
      pricings.every(({ billing_interval }) => billing_interval !== interval),
    ) ?? null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      {fields.map((field, i) => (
        <Box
          key={field.id}
          sx={{
            display: 'grid',
            gridTemplateColumns: '30% 1fr',
            alignContent: 'end',
            columnGap: 2,
            position: 'relative',
          }}
        >
          {!watch(`${name}.${i}.id`) && pricings.length !== 1 && (
            <IconButton
              size="small"
              onClick={() => remove(i)}
              sx={{ gridColumn: '1 / -1', justifySelf: 'end', mt: -1.5 }}
            >
              <DeleteOutline fontSize="small" />
            </IconButton>
          )}

          <Controller
            control={control}
            name={`${name}.${i}.total_amount_micros`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                onChange={(e) => {
                  clearErrors(`${name}.${i}.total_amount_micros`);
                  field.onChange(e);
                }}
                variant="standard"
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                slotProps={{ ...baseCurrencySlotProps }}
              />
            )}
          />

          <Controller
            control={control}
            name={`${name}.${i}.billing_interval`}
            render={({ field, fieldState }) => (
              <TextField
                {...field}
                onChange={(e) => {
                  clearErrors(`${name}.${i}.billing_interval`);
                  field.onChange(e);
                }}
                variant="standard"
                error={!!fieldState.error}
                helperText={fieldState.error?.message}
                select
              >
                {intervals
                  .filter(
                    (interval) =>
                      field.value === interval ||
                      pricings.every((p) => p.billing_interval !== interval),
                  )
                  .map((interval) => (
                    <MenuItem key={interval} value={interval}>
                      {intervalLabels[interval]}
                    </MenuItem>
                  ))}
              </TextField>
            )}
          />
        </Box>
      ))}

      {!!nextUnselectedInterval && (
        <Box display="flex" justifyContent="end">
          <Button
            variant="text"
            startIcon={<Add />}
            onClick={() =>
              append({
                billing_interval: nextUnselectedInterval,
                total_amount_micros: 0,
              })
            }
          >
            {t('Adicionar valor')}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default PlanForm;
export type { SubmittedPlan };
