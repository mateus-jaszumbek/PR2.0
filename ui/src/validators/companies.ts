import { z } from 'zod';

import { CompanyEntityType } from '@/components/Configurations/CompanyData/FormFields';
import { t } from '@/i18n';
import {
  validateCnpj,
  validateCpf,
  validatePhone,
  validateZipcode,
} from '@/utils/validates';

export const getUpdateCompanySchema = () => {
  const nonEmptyString = z.string().nonempty(t('Este campo é obrigatório'));
  const phoneSchema = z
    .string()
    .optional()
    .refine(
      async (phone) => {
        if (phone) return await validatePhone(phone);
        return !phone;
      },
      { message: t('O número informado é inválido') },
    )
    .transform((value) => value || null);

  const maxLengthString = (max: number) => {
    const message = t('Este campo deve conter no máximo {{max}} caracteres', {
      max,
    });

    return z
      .string()
      .max(max, { message })
      .transform((value) => value.trim() || null);
  };

  return z
    .object({
      entity_type: z.nativeEnum(CompanyEntityType),
      cpf: z.string().nullable(),
      cnpj: z.string().nullable(),
      full_name: nonEmptyString.max(255, {
        message: t('Este campo deve conter no máximo {{max}} caracteres', {
          max: 255,
        }),
      }),
      display_name: maxLengthString(255),
      email: nonEmptyString.email(t('O e-mail informado é inválido')),
      website_url: z.union([
        z.literal(''),
        z.string().trim().url(t('O site informado é inválido')),
      ]),
      phone: phoneSchema,
      alternative_phone: phoneSchema,
      zipcode: z
        .string()
        .nonempty(t('Este campo é obrigatório'))
        .refine(validateZipcode, { message: t('O CEP informado é inválido') }),
      number: maxLengthString(255),
      street: maxLengthString(255),
      neighbourhood: maxLengthString(255),
      complement: maxLengthString(255),
      state: maxLengthString(255),
      city: maxLengthString(255),
      country: maxLengthString(255),
    })
    .superRefine((data, ctx) => {
      if (data.entity_type === CompanyEntityType.Individual) {
        if (!data.cpf) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cpf'],
            message: t('Este campo é obrigatório'),
          });
        }

        if (data.cpf && !validateCpf(data.cpf)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cpf'],
            message: t('O CPF informado é inválido'),
          });
        }
      } else if (data.entity_type === CompanyEntityType.LegalEntity) {
        if (!data.cnpj) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cnpj'],
            message: t('Este campo é obrigatório'),
          });
        }

        if (data.cnpj && !validateCnpj(data.cnpj)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['cnpj'],
            message: t('O CNPJ informado é inválido'),
          });
        }
      }
    });
};
