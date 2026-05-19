import * as z from 'zod';

import { t } from '@/i18n';
import { validatePhone } from '@/utils/validates';

export const getInviteUserSchema = () =>
  z.object({
    name: z.string().min(1, t('Nome é obrigatório')),
    email: z
      .string()
      .min(1, t('E-mail é obrigatório'))
      .email(t('E-mail inválido')),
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
    cpf: z.string().optional(),
    avatar: z.string().optional(),
    is_admin: z.boolean(),
    own_data_only: z.boolean(),
    groups: z.array(z.number()).optional(),
  });
