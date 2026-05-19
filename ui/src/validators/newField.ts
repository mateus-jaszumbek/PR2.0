import { z } from 'zod';

export const newFieldSchema = z.object({
  name: z.string().min(1, { message: 'Nome do campo é obrigatório' }),
  type: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.enum(
      [
        'text',
        'date',
        'datetime',
        'time',
        'checkbox',
        'boolean',
        'currency',
        'cpf',
        'cnpj',
        'select',
        'integer',
        'decimal',
        'phone',
        'email',
        'document',
      ],
      {
        invalid_type_error: 'Tipo de campo inválido',
        required_error: 'Tipo é obrigatório',
      },
    ),
  ),
  select_options: z.array(z.string()),
  is_required: z.boolean(),
  default_value: z.union([z.string(), z.number()]).optional(),
  columns_count: z
    .number()
    .int()
    .min(1, { message: 'Deve ser pelo menos 1 coluna' }),
  tab: z.number().refine((val) => val !== 0, { message: 'Aba é obrigatório' }),
  group: z.number().optional(),
  dependencies: z.string().optional(),
  description: z.string().optional(),
  position: z.number().optional(),
  max_length: z.number().optional(),
  module: z.string().optional(),
  is_list_display: z.boolean().optional(),
  editable: z.boolean().optional(),
  is_active: z.boolean().optional(),
});
