import { getFieldByName } from '@/components/Module/Form/Tabs/CreditModule/utils';
import { t } from '@/i18n';
import {
  DynamicFieldGroup,
  DynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';

const getFieldValue = (
  field: DynamicFieldOption,
  values: Record<number, string | null>,
) => Number(values[field.id] ?? 0);

export const CalculatedFields = {
  Contrato: {
    'Valor atualizado contrato': {
      handler: (
        { fields }: DynamicFieldGroup,
        values: Record<number, string | null>,
      ) => {
        const totalPaidField = getFieldByName('Total pago contrato', fields);
        const outstandingBalanceField = getFieldByName('Saldo devedor', fields);
        if (!totalPaidField || !outstandingBalanceField) return 0;

        const value =
          getFieldValue(outstandingBalanceField, values) +
          getFieldValue(totalPaidField, values);
        return Math.max(0, value);
      },
      helperText: `${t('Saldo devedor')} + ${t('Total pago contrato')}`,
    },
  },
};

export type CalculatedFieldGroup = keyof typeof CalculatedFields;
export type CalculatedFieldName<G extends CalculatedFieldGroup> =
  keyof (typeof CalculatedFields)[G];

export const isCalculatedField = (groupName: string, fieldName: string) => {
  const calculatedFields = CalculatedFields[groupName as CalculatedFieldGroup];
  return Object.keys(calculatedFields || [])?.includes(fieldName);
};
