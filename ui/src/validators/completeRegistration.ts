import { z } from 'zod';

import { t } from '@/i18n';
import { validateCpf } from '@/utils/validates';

export function getCompleteRegistrationSchema() {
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
      password: z
        .string()
        .min(8, { message: t('A senha deve ter pelo menos 8 caracteres') })
        .refine((password) => /[A-Z]/.test(password), {
          message: t('A senha deve ter pelo menos uma letra maiúscula'),
        })
        .refine((password) => /\d/.test(password), {
          message: t('A senha deve ter pelo menos um número'),
        })
        .refine((password) => /[^A-Za-z0-9]/.test(password), {
          message: t('A senha deve ter pelo menos um caractere especial'),
        }),
      re_password: z.string().min(8, {
        message: t('A senha deve ter pelo menos 8 caracteres'),
      }),
      cpf: z.string().refine((cpf) => validateCpf(cpf), {
        message: t('O CPF informado é inválido'),
      }),
    })
    .superRefine((data, ctx) => {
      if (data.re_password !== data.password) {
        ctx.addIssue({
          code: 'custom',
          message: t('As senhas não são iguais'),
          path: ['re_password'],
        });
      }
    });
}
