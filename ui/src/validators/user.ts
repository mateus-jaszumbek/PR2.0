import { z } from 'zod';

import { t } from '@/i18n';
import { validatePhone } from '@/utils/validates';
import { getStrongPasswordSchema } from '@/validators/register';

export const getUpdateUserDataSchema = () => {
  const refinePhone = async (phone?: string) => {
    if (phone) return await validatePhone(phone);
    return !phone;
  };

  return z.object({
    name: z
      .string()
      .max(255, { message: t('O nome deve ter no máximo 255 caracteres') })
      .nonempty({ message: t('O nome não pode ser vazio') })
      .refine((name) => !!name.trim(), t('O nome não pode ser vazio')),
    email: z.string().email({ message: t('O e-mail informado é inválido') }),
    phone: z
      .string()
      .optional()
      .refine(refinePhone, t('O telefone informado é inválido')),
  });
};

export const getUpdatePasswordSchema = () => {
  return z
    .object({
      current_password: z.string().nonempty(t('A senha atual é obrigatória')),
      new_password: getStrongPasswordSchema().and(
        z.string().nonempty(t('A nova senha é obrigatória')),
      ),
      re_new_password: z.string(),
    })
    .superRefine(({ current_password, new_password, re_new_password }, ctx) => {
      if (current_password === new_password) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['new_password'],
          message: t('A nova senha não pode ser igual a senha atual'),
        });
        return;
      }

      if (new_password !== re_new_password) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['re_new_password'],
          message: t('As senhas não coincidem!'),
        });
        return;
      }
    });
};
