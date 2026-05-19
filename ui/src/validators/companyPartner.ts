import { z } from 'zod';

export const companyPartnerSchema = z.object({
  name: z.string().min(1, 'Nome do parceiro é obrigatório'),
  partnership_type: z.string().min(1, 'Tipo de parceiro é obrigatório'),
  contacts: z.array(
    z.object({
      name: z.string().min(1, 'Nome do contato é obrigatório'),
      email: z.string().optional(),
      phone: z.string().optional(),
    }),
  ),
});
