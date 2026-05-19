import { z } from 'zod';

import { t } from '@/i18n';

const MIN_DATE = new Date('1900-01-01');

export function getDashboardFilterSchema() {
  const MSG = {
    invalidDate: t('A data informada é inválida'),
    requiredDate: t('A data é obrigatória'),
    invalidPastDate: t('A data deve estar no passado'),
    invalidRange: t('A data final deve ser maior ou igual à data inicial'),
  };

  const dateValidator = z
    .date({
      errorMap: ({ code }, { data, defaultError }) => {
        if (code === 'invalid_date') return { message: MSG.invalidDate };
        if (code === 'invalid_type' && data === null) {
          return { message: MSG.requiredDate };
        }
        return { message: defaultError };
      },
    })
    .refine(ensureValidDate, { message: MSG.invalidDate })
    .refine(ensureDateInPast, { message: MSG.invalidPastDate });

  return z
    .object({
      responsible_user: z.number().nullable(),
      company_partner: z.number().nullable(),
      city: z.string().optional(),
      created_at__gt: dateValidator,
      created_at__lte: dateValidator,
    })
    .superRefine(({ created_at__gt, created_at__lte }, ctx) => {
      const isValidRange = ensureEndDateGreaterThanInitialDate(
        created_at__gt,
        created_at__lte,
      );

      if (!isValidRange) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['created_at__lte'],
          message: MSG.invalidRange,
        });
      }
    })
    .transform((data) => ({
      ...data,
      created_at__gt: transformDate(data.created_at__gt),
      created_at__lte: transformDate(data.created_at__lte),
    }));
}

function ensureValidDate(date: Date): boolean {
  if (!date) return true;
  return date >= MIN_DATE && !isNaN(date.valueOf());
}

function ensureDateInPast(date: Date): boolean {
  if (!date) return true;
  return date <= new Date();
}

function ensureEndDateGreaterThanInitialDate(
  initial: Date,
  end: Date,
): boolean {
  if (!initial || !end) return true;
  return end >= initial;
}

function transformDate(date: Date) {
  return date.toISOString();
}
