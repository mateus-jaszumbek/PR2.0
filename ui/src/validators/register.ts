import { z } from 'zod';

import { t } from '@/i18n';
import { SPECIAL_CHARACTERS_REGEX } from '@/utils/constants';
import { validateCnpj, validateCpf, validatePhone } from '@/utils/validates';

export function getStrongPasswordSchema() {
  return z.string().superRefine((password, ctx) => {
    if (password.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { custom_code: 'min_length' },
        message: t('A senha deve ter pelo menos 8 caracteres'),
      });
    }

    if (!/[A-Z]/.test(password)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { custom_code: 'uppercase_letter_missing' },
        message: t('A senha deve ter pelo menos uma letra maiúscula'),
      });
    }

    if (!/\d/.test(password)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { custom_code: 'number_missing' },
        message: t('A senha deve ter pelo menos um número'),
      });
    }

    if (!SPECIAL_CHARACTERS_REGEX.test(password)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        params: { custom_code: 'special_char_missing' },
        message: t('A senha deve ter pelo menos um caractere especial'),
      });
    }
    return ctx;
  });
}

export function getRegisterSchema() {
  return z
    .object({
      name: z
        .string()
        .max(255, { message: t('O nome deve ter no máximo 255 caracteres') })
        .nonempty({ message: t('O nome não pode ser vazio') })
        .refine((name) => !!name.trim(), {
          message: t('O nome não pode ser vazio'),
        }),
      email: z.string().email({ message: t('O e-mail informado é inválido') }),
      password: getStrongPasswordSchema(),
      re_password: z
        .string()
        .min(8, { message: t('A senha deve ter pelo menos 8 caracteres') }),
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
      cpf: z.string().refine((cpf) => validateCpf(cpf), {
        message: t('O CPF informado é inválido'),
      }),
      cnpj: z.string().optional(),
      company_full_name: z.string().optional(),
      company_display_name: z.string().optional(),
      no_cnpj: z.boolean(),
      initial_analysis_number: z
        .preprocess(
          (val) => (typeof val === 'string' ? Number(val) : val),
          z
            .number()
            .int()
            .positive({
              message: t(
                'O identificador inicial para análise deve ser um número positivo',
              ),
            }),
        )
        .optional(),
      initial_contract_number: z
        .preprocess(
          (val) => (typeof val === 'string' ? Number(val) : val),
          z
            .number()
            .int()
            .positive({
              message: t(
                'O identificador inicial para contrato deve ser um número positivo',
              ),
            }),
        )
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.no_cnpj) return;

      if (!data.cnpj) {
        ctx.addIssue({
          code: 'custom',
          path: ['cnpj'],
          message: t('O CNPJ não pode ser vazio'),
        });
      }

      if (data.cnpj && !validateCnpj(data.cnpj)) {
        ctx.addIssue({
          code: 'custom',
          path: ['cnpj'],
          message: t('O CNPJ informado é inválido'),
        });
      }

      if (!data.company_full_name) {
        ctx.addIssue({
          code: 'custom',
          path: ['company_full_name'],
          message: t('A razão social não pode ser vazia'),
        });
      }

      if (!data.company_display_name) {
        ctx.addIssue({
          code: 'custom',
          path: ['company_display_name'],
          message: t('O nome fantasia não pode ser vazio'),
        });
      }
    });
}
