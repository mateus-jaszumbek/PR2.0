import { z } from 'zod';

import { t } from '@/i18n';
import { validateCpf } from '@/utils/validates';

export const getLoginSchema = () => {
  const invalidEmailOrCPFMessage = t('E-mail ou CPF inválido');

  const cpfSchema = z.string().refine((cpf) => validateCpf(cpf), {
    message: invalidEmailOrCPFMessage,
  });

  const emailOrCPFSchema = z.union([
    z.string().email({ message: invalidEmailOrCPFMessage }),
    cpfSchema,
  ]);

  return z.object({
    emailOrCPF: emailOrCPFSchema,
    password: z.string().nonempty(t('A senha é obrigatória')),
  });
};
