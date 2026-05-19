import { z } from 'zod';

import { t } from '@/i18n';

export const communicationSchema = z
  .object({
    name: z
      .string()
      .max(255, { message: t('O nome deve ter no máximo 255 caracteres') })
      .nonempty({ message: t('O nome não pode ser vazio') }),
    description: z
      .string()
      .trim()
      .min(1, { message: t('A descrição é obrigatória') }),
    module: z
      .string()
      .nonempty({ message: t('O módulo é obrigatório') })
      .refine((v) => !!v.trim(), { message: t('O módulo é obrigatório') }),
    send_to_client: z.boolean().default(false),
    send_to_responsible: z.boolean().default(false),
    send_to_partner: z.boolean().default(false),
    is_whatsapp_active: z.boolean().default(false),
    whatsapp_body: z.string().optional(),
    is_email_active: z.boolean().default(false),
    email_body: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const {
      send_to_client,
      send_to_responsible,
      send_to_partner,
      is_whatsapp_active,
      whatsapp_body,
      is_email_active,
      email_body,
    } = data;

    if (!send_to_client && !send_to_responsible && !send_to_partner) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['send_to_client'],
        message: t('Selecione pelo menos um destinatário'),
      });
    }

    if (is_whatsapp_active && (!whatsapp_body || !whatsapp_body.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['whatsapp_body'],
        message: t('O conteúdo do WhatsApp é obrigatório'),
      });
    }

    if (is_email_active && (!email_body || !email_body.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email_body'],
        message: t('O conteúdo do e-mail é obrigatório'),
      });
    }
  });

export type CommunicationFormData = z.infer<typeof communicationSchema>;
