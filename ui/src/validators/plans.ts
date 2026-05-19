import { z } from 'zod';

import { t } from '@/i18n';
import { BillingInterval } from '@/types/api/plans';

export function getPlanFormSchema() {
  const counterSchema = z
    .string()
    .optional()
    .refine(ensureValidCount, { message: t('Digite um número válido') })
    .transform(Number);

  const pricingsSchema = z.object({
    billing_interval: z.nativeEnum(BillingInterval, {
      message: 'O período é obrigatório',
    }),
    total_amount_micros: z
      .number({ message: t('O valor é obrigatório') })
      .int()
      .gt(0, { message: t('O valor é obrigatório') }),
  });

  return z
    .object({
      name: z.string().nonempty({ message: 'O nome do plano é obrigatório' }),
      pricings: z.array(pricingsSchema),
      user_quota_count: counterSchema,
      user_quota_unlimited: z.boolean(),
      contract_quota_count: counterSchema,
      contract_quota_unlimited: z.boolean(),
      storage_usage_quota_megabytes: counterSchema,
      storage_usage_quota_unlimited: z.boolean(),
      email_sending_quota_unlimited: z.boolean(),
      whatsapp_sending_quota_unlimited: z.boolean(),
      is_customer_portal_available: z.boolean(),
      is_analyze_module_available: z.boolean(),
      is_contract_module_available: z.boolean(),
    })
    .transform((plan) => {
      const {
        user_quota_unlimited,
        contract_quota_unlimited,
        storage_usage_quota_unlimited,
        email_sending_quota_unlimited,
        whatsapp_sending_quota_unlimited,
        ...rest
      } = plan;

      return {
        ...rest,
        is_user_quota_limited: !user_quota_unlimited,
        is_contract_quota_limited: !contract_quota_unlimited,
        is_storage_usage_quota_limited: !storage_usage_quota_unlimited,
        is_email_sending_quota_limited: !email_sending_quota_unlimited,
        is_whatsapp_sending_quota_limited: !whatsapp_sending_quota_unlimited,
      };
    });
}

function ensureValidCount(count?: string) {
  if (!count) return true;
  return !Number.isNaN(Number(count.replace(/\./g, '')));
}
