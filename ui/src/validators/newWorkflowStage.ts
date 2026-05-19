import { z } from 'zod';

export const newWorkflowStageSchema = z.object({
  name: z.string().min(1, 'O nome da etapa é obrigatório'),
  group: z.coerce.number().min(1, 'O grupo é obrigatório'),
  position: z.coerce
    .number({
      invalid_type_error: 'A posição deve ser um número',
      required_error: 'A posição é obrigatória',
    })
    .min(1, 'A posição é obrigatória'),
  description: z.string().optional(),
  deadline_days: z.coerce
    .number({
      invalid_type_error: 'O prazo deve ser um número',
      required_error: 'O prazo é obrigatório',
    })
    .min(0, 'O prazo deve ser um número positivo'),
  progress_percent: z.coerce
    .number({
      invalid_type_error: 'A porcentagem de progresso deve ser um número',
      required_error: 'A porcentagem de progresso é obrigatória',
    })
    .min(0, 'A porcentagem de progresso deve ser um número positivo')
    .max(100, 'A porcentagem de progresso não pode ser maior que 100'),
  module: z.string().optional(),
});
