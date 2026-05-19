'use client';

import { useTranslation } from 'react-i18next';

import Dynamics from '@/components/Dynamics';
import { ITabProps } from '@/components/Module/Form/Tabs';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Box, Typography } from '@mui/material';

const DynamicAnalysisTab = ({ dynamicTab }: ITabProps) => {
  const { t } = useTranslation();
  const { fieldValues, updateValue, fieldErrors } = useModulesForm();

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
                value={fieldValues[field.id]}
                error={!!fieldErrors[field.id]}
                helperText={fieldErrors[field.id]}
              />
            ))}
          </Dynamics.Group>
        ))}
      </Dynamics.Tab>
    </Box>
  );
};

export default DynamicAnalysisTab;
