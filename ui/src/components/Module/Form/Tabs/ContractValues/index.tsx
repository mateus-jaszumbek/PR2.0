'use client';

import { useTranslation } from 'react-i18next';

import Dynamics from '@/components/Dynamics';
import { ITabProps } from '@/components/Module/Form/Tabs';
import {
  isCalculatedField,
  CalculatedFieldGroup,
  CalculatedFieldName,
  CalculatedFields,
} from '@/components/Module/Form/Tabs/ContractValues/utils';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import {
  DynamicFieldGroup,
  DynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';
import { Box, InputAdornment, Typography } from '@mui/material';

const ContractValuesTab = ({ dynamicTab }: ITabProps) => {
  const { t } = useTranslation();
  const { fieldValues, updateValue, fieldErrors } = useModulesForm();

  const getCalculatedField = (
    groupName: CalculatedFieldGroup,
    fieldName: string,
  ) => {
    if (!Object.keys(CalculatedFields).includes(groupName)) return null;
    const group = CalculatedFields[groupName];
    if (!Object.keys(group).includes(fieldName)) return null;
    const field = group[fieldName as CalculatedFieldName<CalculatedFieldGroup>];
    return field;
  };

  const getCalculatedValue = (
    groupName: CalculatedFieldGroup,
    fieldName: string,
  ) => {
    const field = getCalculatedField(groupName, fieldName);
    if (!field) return 0;
    const dynamicGroup = dynamicTab.groups.find(
      ({ name }) => name === groupName,
    );
    if (!dynamicGroup) return null;
    return field.handler(dynamicGroup, fieldValues);
  };

  const getCalculatedHelperText = (
    groupName: CalculatedFieldGroup,
    fieldName: string,
  ) => {
    const field = getCalculatedField(groupName, fieldName);
    if (!field) return;
    const dynamicGroup = dynamicTab.groups.find(
      ({ name }) => name === groupName,
    );
    if (!dynamicGroup) return;
    return field.helperText;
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

  const getDynamicFieldHelperText = (
    group: DynamicFieldGroup,
    field: DynamicFieldOption,
  ) => {
    return !isCalculatedField(group.name, field.name)
      ? fieldErrors[field.id]
      : getCalculatedHelperText(
          group.name as CalculatedFieldGroup,
          field.name as CalculatedFieldName<CalculatedFieldGroup>,
        );
  };

  const getFieldSlotProps = (fieldName: string) => {
    if (fieldName !== 'Percentual pro soluto') return;

    return {
      input: {
        startAdornment: <InputAdornment position="start">%</InputAdornment>,
      },
    };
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
                helperText={getDynamicFieldHelperText(group, field)}
                error={!!fieldErrors[field.id]}
                slotProps={getFieldSlotProps(field.name)}
              />
            ))}
          </Dynamics.Group>
        ))}
      </Dynamics.Tab>
    </Box>
  );
};

export default ContractValuesTab;
