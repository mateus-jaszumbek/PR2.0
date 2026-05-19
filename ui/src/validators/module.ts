import { z } from 'zod';

import { t } from '@/i18n';

const MIN_DATE = new Date('1900-01-01');

export function getModuleFilterSchema() {
  const MSG = {
    invalidDate: t('A data informada é inválida'),
    invalidPastDate: t('A data deve estar no passado'),
    invalidRange: t('A data final deve ser maior ou igual à data inicial'),
    invalidStageEvolution: t(
      'A etapa de origem e a nova etapa não podem ser iguais',
    ),
  };

  const dateValidator = z
    .date({ errorMap: () => ({ message: MSG.invalidDate }) })
    .nullable()
    .refine(ensureValidDate, { message: MSG.invalidDate })
    .refine(ensureDateInPast, { message: MSG.invalidPastDate });

  return z
    .object({
      number: z.string().optional(),
      analysis__number: z.string().optional(),
      customer__name: z.string().optional(),
      customer__cpf: z.string().optional(),
      responsible_user__name: z.string().optional(),
      current_stage: z.array(z.string()).default([]),
      company_partner: z.number().nullable(),
      company_partner__contact: z.number().nullable(),
      latest_evolution__from_stage: z.number().nullable(),
      latest_evolution__to_stage: z.number().nullable(),
      latest_evolution__created_at__gte: dateValidator,
      latest_evolution__created_at__lte: dateValidator,
      created_at__gte: dateValidator,
      created_at__lte: dateValidator,
    })
    .superRefine((value, ctx) => {
      const isValidCreatedAtRange = ensureEndDateGreaterThanInitialDate(
        value.created_at__gte,
        value.created_at__lte,
      );

      if (!isValidCreatedAtRange) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['created_at__lte'],
          message: MSG.invalidRange,
        });
      }

      const isValidEvolutionCreatedAtRange =
        ensureEndDateGreaterThanInitialDate(
          value.latest_evolution__created_at__gte,
          value.latest_evolution__created_at__lte,
        );

      if (!isValidEvolutionCreatedAtRange) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['latest_evolution__created_at__lte'],
          message: MSG.invalidRange,
        });
      }

      const isValidEvolution = ensureValidEvolution(
        value.latest_evolution__from_stage,
        value.latest_evolution__to_stage,
      );

      if (!isValidEvolution) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['latest_evolution__to_stage'],
          message: MSG.invalidStageEvolution,
        });
      }
    })
    .transform((data) => ({
      ...data,
      created_at__gte: transformDate(data.created_at__gte),
      created_at__lte: transformDate(data.created_at__lte),
      latest_evolution__created_at__gte: transformDate(
        data.latest_evolution__created_at__gte,
      ),
      latest_evolution__created_at__lte: transformDate(
        data.latest_evolution__created_at__lte,
      ),
    }));
}

function ensureValidDate(date: Date | null): boolean {
  if (!date) return true;
  return date >= MIN_DATE && !isNaN(date.valueOf());
}

function ensureDateInPast(date: Date | null): boolean {
  if (!date) return true;
  return date <= new Date();
}

function ensureEndDateGreaterThanInitialDate(
  initial: Date | null,
  end: Date | null,
): boolean {
  if (!initial || !end) return true;
  return end >= initial;
}

function transformDate(date: Date | null): string | null {
  return date ? date.toISOString().split('T')[0] : null;
}

function ensureValidEvolution(
  from_stage: number | null,
  to_stage: number | null,
) {
  if (!from_stage || !to_stage) return true;

  return from_stage !== to_stage;
}
