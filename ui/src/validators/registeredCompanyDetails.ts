import { z } from 'zod';

import { t } from '@/i18n';
import { BillingInterval } from '@/types/api/plans';
import { validFutureDate } from '@/validators/registrationInvite';

export const getUpdatePlanSchema = () => {
  const schema = z.object({
    plan: z.number({ message: t('O plano é obrigatório') }).int(),
    billing_interval: z.nativeEnum(BillingInterval, {
      message: 'O período é obrigatório',
    }),
    valid_until: z
      .date({ errorMap: () => ({ message: t('A data informada é inválida') }) })
      .nullable()
      .refine((date) => !date || validFutureDate(date), {
        message: t('A data de validade do plano deve ser uma data futura'),
      })
      .transform((value) => value?.toISOString() || null),
    total_discount_micros: z.number().int().optional(),
    plan_pricing: z.number().int().optional(),
    installments_count: z
      .number({ message: t('O número de parcelas é obrigatório') })
      .int(),
  });

  return schema;
};
