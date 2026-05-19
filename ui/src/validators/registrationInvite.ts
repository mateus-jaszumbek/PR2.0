import { z } from 'zod';

import { t } from '@/i18n';
import { BillingInterval } from '@/types/api/plans';
import { dateZeroHour } from '@/utils';
import { validatePhone } from '@/utils/validates';

export const validFutureDate = (date: Date) => {
  return date.getTime() > dateZeroHour().getTime();
};

export const registrationInviteSchema = () => {
  return z.object({
    plan: z.number({ message: t('O plano é obrigatório') }).int(),
    billing_interval: z.nativeEnum(BillingInterval, {
      message: 'O período é obrigatório',
    }),
    total_discount_micros: z.number().int().optional(),
    installments_count: z
      .number({ message: t('O número de parcelas é obrigatório') })
      .int(),
    valid_until: z
      .date({ errorMap: () => ({ message: t('A data informada é inválida') }) })
      .nullable()
      .refine((date) => !date || validFutureDate(date), {
        message: t('A data de validade do plano deve ser uma data futura'),
      })
      .transform((value) => (value ? value.toISOString() : null)),
    expires_at: z
      .date({ errorMap: () => ({ message: t('A data informada é inválida') }) })
      .refine(validFutureDate, {
        message: t('A data de expiração deve ser uma data futura'),
      })
      .transform((value) => value.toISOString()),
    name: z
      .string()
      .nonempty(t('O nome não pode ser vazio'))
      .max(255, t('O nome deve ter no máximo 255 caracteres')),
    email: z.string().email({ message: t('O e-mail informado é inválido') }),
    phone: z
      .string()
      .optional()
      .refine(
        async (phone) => {
          if (phone) return await validatePhone(phone);
          return !phone;
        },
        { message: t('O telefone informado é inválido') },
      ),
  });
};
