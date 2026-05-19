'use client';

import { useTranslation } from 'react-i18next';

import Dynamics from '@/components/Dynamics';
import { ITabProps } from '@/components/Module/Form/Tabs';
import {
  CalculatedFieldGroup,
  CalculatedFieldName,
  CalculatedFields,
  handlersMapping,
} from '@/components/Module/Form/Tabs/CreditModule/utils';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import {
  DynamicFieldGroup,
  DynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';
import { Box, Typography } from '@mui/material';

const CreditModuleTab = ({ dynamicTab }: ITabProps) => {
  const { t } = useTranslation();
  const { fieldValues, updateValue, fieldErrors } = useModulesForm();

  const isCalculatedField = (groupName: string, fieldName: string) => {
    const calculatedFields = CalculatedFields[
      groupName as CalculatedFieldGroup
    ] as readonly string[] | undefined;
    return calculatedFields?.includes(fieldName);
  };

  const getCalculatedValue = <
    G extends CalculatedFieldGroup,
    F extends CalculatedFieldName<G>,
  >(
    groupName: G,
    fieldName: F,
  ) => {
    const group = dynamicTab.groups.find(({ name }) => name === groupName);
    if (!group) return 0;

    if (!Object.hasOwn(handlersMapping, groupName)) return;
    const handlers = handlersMapping[groupName];

    if (!handlers) return 0;
    if (!Object.hasOwn(handlers, fieldName)) return 0;

    const handler = handlers[fieldName];
    if (!handler) return 0;

    return handler(group, fieldValues);
  };

  const getDynamicFieldValue = (
    group: DynamicFieldGroup,
    field: DynamicFieldOption,
  ) => {
    return !isCalculatedField(group.name, field.name)
      ? fieldValues[field.id]
      : getCalculatedValue(
          group.name as CalculatedFieldGroup,
          field.name as CalculatedFieldName<CalculatedFieldGroup>,
        );
  };

  const getHelperText = (fieldName: string) => {
    const helperText: Record<
      CalculatedFieldName<CalculatedFieldGroup>,
      string
    > = {
      'Total aprovação para análise de crédito (aprovada)': `${t('Total venda')} - ${t('Total pagamento')}`,
      'Total pagamento (aprovada)': `${t('Valor financiamento')} + ${t('Valor subsídio')} + ${t('FGTS')} + ${t('Entrada')} + ${t('Recurso próprio')}`,
      'Total pagamento': `${t('Valor financiamento')} + ${t('Valor subsídio')} + ${t('FGTS')} + ${t('Entrada')} + ${t('Recurso próprio')}`,
      'Total para análise de crédito': `${t('Total venda')} - ${t('Total pagamento')}`,
      'Total venda (aprovada)': `${t('Valor imóvel')} - ${t('Valor desconto')}`,
      'Total venda': `${t('Valor imóvel')} - ${t('Valor desconto')}`,
    };

    return (
      helperText[fieldName as CalculatedFieldName<CalculatedFieldGroup>] ||
      undefined
    );
  };

  return (
    <Box
      width="100%"
      height="100%"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 2,
      }}
    >
      <Dynamics.Tab>
        {dynamicTab.no_groups_dynamic_fields.length === 0 &&
          dynamicTab.groups.length === 0 && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('Ainda não existem campos cadastrados para esta aba.')}
            </Typography>
          )}

        {dynamicTab.no_groups_dynamic_fields.map((field) => (
          <Dynamics.Field
            key={field.id}
            dynamicField={field}
            onChange={(value) => updateValue(field.id, value)}
            value={fieldValues[field.id]}
            error={!!fieldErrors[field.id]}
            helperText={fieldErrors[field.id]}
          />
        ))}

        {dynamicTab.groups.map((group) => (
          <Dynamics.Group key={group.id} groupName={group.name}>
            {group.fields.length === 0 && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t('Ainda não existem campos cadastrados para este agrupador.')}
              </Typography>
            )}

            {group.fields.map((field) => (
              <Dynamics.Field
                key={field.id}
                dynamicField={field}
                onChange={(value) => updateValue(field.id, value)}
                value={getDynamicFieldValue(group, field)}
                disabled={isCalculatedField(group.name, field.name)}
                helperText={fieldErrors[field.id] || getHelperText(field.name)}
                error={!!fieldErrors[field.id]}
              />
            ))}
          </Dynamics.Group>
        ))}
      </Dynamics.Tab>
    </Box>
  );
};

export default CreditModuleTab;
