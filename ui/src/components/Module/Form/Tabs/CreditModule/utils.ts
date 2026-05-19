import {
  DynamicFieldGroup,
  DynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';

export const CalculatedFields = {
  'Análise de crédito': [
    'Total venda',
    'Total pagamento',
    'Total para análise de crédito',
  ],
  'Análise aprovada pelo banco': [
    'Total venda (aprovada)',
    'Total pagamento (aprovada)',
    'Total aprovação para análise de crédito (aprovada)',
  ],
} as const;

export type CalculatedFieldGroup = keyof typeof CalculatedFields;
export type CalculatedFieldName<G extends CalculatedFieldGroup> =
  (typeof CalculatedFields)[G][number];

export type HandlersMapping = {
  [Group in CalculatedFieldGroup]: {
    [Field in CalculatedFieldName<Group>]: (
      group: DynamicFieldGroup,
      values: Record<number, string | null>,
    ) => number;
  };
};

export const handlerFunctions = {
  totalSale: (
    group: DynamicFieldGroup,
    values: Record<number, string | null>,
    fields: { property: string; discount: string },
  ) => {
    const discountField = getFieldByName(fields.discount, group.fields);
    const propertyValueField = getFieldByName(fields.property, group.fields);
    if (!propertyValueField || !discountField) return 0;

    const value =
      getFieldValue(propertyValueField, values) -
      getFieldValue(discountField, values);

    return Math.max(0, value);
  },

  totalPayment: (
    group: DynamicFieldGroup,
    values: Record<number, string | null>,
    fields: {
      financing: string;
      subsidy: string;
      fgts: string;
      downPayment: string;
      ownResources: string;
    },
  ) => {
    const financingField = getFieldByName(fields.financing, group.fields);
    const subsidyField = getFieldByName(fields.subsidy, group.fields);
    const fgtsField = getFieldByName(fields.fgts, group.fields);
    const downPaymentField = getFieldByName(fields.downPayment, group.fields);
    const ownResourcesField = getFieldByName(fields.ownResources, group.fields);

    if (
      !financingField ||
      !subsidyField ||
      !fgtsField ||
      !downPaymentField ||
      !ownResourcesField
    ) {
      return 0;
    }

    const value =
      getFieldValue(financingField, values) +
      getFieldValue(subsidyField, values) +
      getFieldValue(fgtsField, values) +
      getFieldValue(downPaymentField, values) +
      getFieldValue(ownResourcesField, values);

    return Math.max(0, value);
  },
};

export function getFieldByName(
  fieldName: string,
  fields: DynamicFieldOption[],
) {
  return fields.find(({ name }) => name === fieldName) || null;
}

function getFieldValue(
  field: DynamicFieldOption,
  values: Record<number, string | null>,
) {
  return Number(values[field.id] ?? 0);
}

export const handlersMapping: HandlersMapping = {
  'Análise de crédito': {
    'Total venda': (group, values) =>
      handlerFunctions.totalSale(group, values, {
        property: 'Valor imóvel',
        discount: 'Valor desconto',
      }),
    'Total pagamento': (group, values) =>
      handlerFunctions.totalPayment(group, values, {
        downPayment: 'Valor entrada',
        fgts: 'Valor FGTS',
        financing: 'Valor financiamento',
        ownResources: 'Valor recurso próprio',
        subsidy: 'Valor subsídio',
      }),
    'Total para análise de crédito': (group, values) => {
      const totalSale = handlerFunctions.totalSale(group, values, {
        property: 'Valor imóvel',
        discount: 'Valor desconto',
      });
      const totalPayment = handlerFunctions.totalPayment(group, values, {
        downPayment: 'Valor entrada',
        fgts: 'Valor FGTS',
        financing: 'Valor financiamento',
        ownResources: 'Valor recurso próprio',
        subsidy: 'Valor subsídio',
      });
      return totalSale - totalPayment;
    },
  },

  'Análise aprovada pelo banco': {
    'Total venda (aprovada)': (group, values) =>
      handlerFunctions.totalSale(group, values, {
        property: 'Valor imóvel (aprovada)',
        discount: 'Valor desconto (aprovada)',
      }),
    'Total pagamento (aprovada)': (group, values) =>
      handlerFunctions.totalPayment(group, values, {
        downPayment: 'Valor entrada (aprovada)',
        fgts: 'Valor FGTS (aprovada)',
        financing: 'Valor financiamento (aprovada)',
        ownResources: 'Valor recurso próprio (aprovada)',
        subsidy: 'Valor subsídio (aprovada)',
      }),
    'Total aprovação para análise de crédito (aprovada)': (group, values) => {
      const totalSale = handlerFunctions.totalSale(group, values, {
        property: 'Valor imóvel (aprovada)',
        discount: 'Valor desconto (aprovada)',
      });
      const totalPayment = handlerFunctions.totalPayment(group, values, {
        downPayment: 'Valor entrada (aprovada)',
        fgts: 'Valor FGTS (aprovada)',
        financing: 'Valor financiamento (aprovada)',
        ownResources: 'Valor recurso próprio (aprovada)',
        subsidy: 'Valor subsídio (aprovada)',
      });
      return totalSale - totalPayment;
    },
  },
};
