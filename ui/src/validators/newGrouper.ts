import { z } from 'zod';

export const newGrouperSchema = z.object({
  name: z.string().min(1, 'O nome do agrupador é obrigatório'),
  tab: z.number().min(1, 'Selecione uma aba válida'),
  position: z.number(),
});
