import { z } from 'zod';

export const accessProfileSchema = z.object({
  name: z.string().min(1, 'Nome do perfil é obrigatório'),
});
