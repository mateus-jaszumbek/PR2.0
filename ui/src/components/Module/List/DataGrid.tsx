'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSearchParams } from 'next/navigation';

import CustomDataGrid from '@/components/CustomDataGrid';
import {
  ColumnSettings,
  VisibleGridColumn,
} from '@/components/CustomDataGrid/util';
import {
  getWorkflowLabel,
  NumberTag,
  ProgressBar,
} from '@/components/Module/List';
import { useAuth } from '@/contexts/AuthContext';
import { useModuleDynamicTabs } from '@/contexts/Module/ModuleDynamicTabs';
import { ModuleType } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModule } from '@/types/api/module';
import { formatPhoneNumber, formatShortDate } from '@/utils';
import { downloadFile } from '@/utils/dom';
import { handleErrorAsync } from '@/utils/handlers';
import { cnpjMask, cpfMask } from '@/utils/masks';
import { Box, Typography } from '@mui/material';
import { BoxProps } from '@mui/material';

interface IModuleDataGridProps {
  module: IModule[];
  onClickRow?: (row: IModule) => void;
  moduleType: ModuleType;
  onOpenAnalysis?: (row: IModule) => void;
  onOpenDelete?: (row: IModule) => void;
}

const ModuleDynamicNames = {
  CreditModuleExpiresField: 'Data vencimento avaliação',
} as const;

export const ModuleDataGrid = (props: IModuleDataGridProps) => {
  const { module, onClickRow, moduleType } = props;
  const { t } = useTranslation();
  const { user } = useAuth();
  const { dynamicTabs } = useModuleDynamicTabs();

  const searchParams = useSearchParams();

  const [loading, setLoading] = useState(false);

  const exportConfig = {
    endpoint: `/api/${moduleType}/export/`,
    filenamePrefix: `${moduleType}_export`,
  };

  const allowedPropertyKeys = new Set<string>([
    'group',
    'name',
    'created_at',
    'stage',
    'deadline',
    'progress',
    'responsible_users',
    'number',
    'cpf',
  ]);

  const getField = (fieldId: number, module: IModule) => {
    const field = module.dynamic_values.find((dv) => {
      if (typeof dv.field === 'object') {
        return dv.field.id === fieldId;
      } else {
        return dv.field === fieldId;
      }
    });

    return field ?? null;
  };

  const getDateFormatPlaceholder = (locale: string = ''): string => {
    if (locale.startsWith('pt')) return 'dd/mm/aaaa';
    if (locale.startsWith('es')) return 'dd/mm/aaaa';
    if (locale.startsWith('en')) return 'mm/dd/yyyy';
    return 'yyyy/mm/dd';
  };

  const formatDate = (value: string) => {
    return formatShortDate(value, user?.language_preference);
  };

  const dynamicFields = dynamicTabs.flatMap(
    ({ no_groups_dynamic_fields, groups }) => {
      return [
        ...no_groups_dynamic_fields,
        ...groups.flatMap(({ fields }) => fields),
      ];
    },
  );

  const creditModuleExpiresField = dynamicFields.find(
    (field) => field.name === ModuleDynamicNames.CreditModuleExpiresField,
  );

  const getParsedDynamicFields = (moduleId: number) => {
    const currentModule = module.find(({ id }) => id === moduleId);
    if (!currentModule) return {};

    const activeFields = dynamicFields.filter(
      ({ is_list_display, is_active }) => is_list_display && is_active,
    );

    return activeFields.reduce(
      (acc, dynamicField) => {
        const currentDynamicValue = getField(dynamicField.id, currentModule);

        let value = currentDynamicValue?.value;

        if (dynamicField.type === 'cpf') {
          value = cpfMask(value || '');
        } else if (dynamicField.type === 'cnpj') {
          value = cnpjMask(value || '');
        } else if (dynamicField.type === 'phone') {
          value = formatPhoneNumber(value || '');
        }

        acc[dynamicField.name] = value;
        return acc;
      },
      {} as Record<string, string | null | undefined>,
    );
  };

  const onlyAnalysisData = (module: IModule) => {
    if (!creditModuleExpiresField) return {};

    return {
      [ModuleDynamicNames.CreditModuleExpiresField]:
        getField(creditModuleExpiresField.id, module)?.value ?? '',
    };
  };

  const onlyAnalysisSettings: ColumnSettings<{
    id: number;
    [ModuleDynamicNames.CreditModuleExpiresField]?: string;
  }> = {
    [ModuleDynamicNames.CreditModuleExpiresField]: {
      label: t('Dt. vencimento'),
      customRender: (date) =>
        date &&
        formatShortDate(
          date.includes('T') ? date : `${date}T00:00:00`,
          user?.language_preference,
        ),
      fallbackValue: getDateFormatPlaceholder(user?.language_preference),
      defaultHidden: true,
      cell: { sx: { width: '150px' } },
    },
  };

  const parsedModule = module.map((module) => ({
    id: module.id,
    number: module.number || '',
    name: module.customers ?? [],
    cpf: module.customers ?? [],
    created_at: module.created_at,
    ...(moduleType === 'analysis' ? onlyAnalysisData(module) : {}),
    group: getWorkflowLabel(module.current_group),
    stage: getWorkflowLabel(module.current_stage),
    progress: module.current_stage?.progress_percent || 0,
    responsible_users: module.responsible_users || [],
    deadline: module.current_deadline_at
      ? formatShortDate(module.current_deadline_at, user?.language_preference)
      : '',
    ...getParsedDynamicFields(module.id),
  }));

  const columnSettings: ColumnSettings<(typeof parsedModule)[0]> = {
    number: {
      label: t('Número'),
      cell: { sx: { width: '88.3px', pr: 2, maxWidth: '200px' } },
      customRender: (value) => <NumberTag number={value} />,
    },
    name: {
      label: t('Nome'),
      customRender: (customers) => {
        const text = customers[0]?.name || '';
        return (
          <WithCount
            text={text.charAt(0).toUpperCase() + text.slice(1)}
            count={customers.length - 1}
          />
        );
      },
      cell: { sx: { maxWidth: '200px' } },
    },
    cpf: {
      label: t('CPF'),
      customRender: (customers) => {
        const text = cpfMask(customers[0]?.cpf || '');
        return <WithCount text={text} count={customers.length - 1} />;
      },
      cell: { sx: { width: '150px' } },
    },
    created_at: {
      label: t('Dt. cadastro'),
      customRender: formatDate,
      cell: { sx: { width: '150px' } },
    },
    ...onlyAnalysisSettings,
    group: { label: t('Grupo'), cell: { sx: { maxWidth: '150px' } } },
    stage: { label: t('Etapa'), cell: { sx: { maxWidth: '150px' } } },
    progress: {
      label: t('Progresso'),
      cell: { sx: { width: '100px' } },
      customRender: (value) => <ProgressBar progress={value} />,
    },
    responsible_users: {
      label: t('Responsáveis'),
      customRender: (responsibleUsers) => {
        const text = responsibleUsers[0]?.name || '';
        return <WithCount text={text} count={responsibleUsers.length - 1} />;
      },
      cell: { sx: { maxWidth: '150px' } },
    },
    deadline: { label: t('Prazo'), cell: { sx: { width: '70px' } } },
  };

  const handleClickRow = (row: { id: number | string }) => {
    onClickRow?.(module.find(({ id }) => Number(id) === row.id)!);
  };

  const handleExportExcel = async (
    visibleColumns: VisibleGridColumn[],
    exportConfig: { endpoint: string; filenamePrefix?: string },
  ) => {
    setLoading(true);

    const queryString = searchParams?.toString()
      ? `?${searchParams.toString()}`
      : '';

    const url = `${exportConfig.endpoint}${queryString || ''}`;

    const [, error] = await handleErrorAsync(async () => {
      const visibleKeys = visibleColumns.map((c) => c.key);

      const activeDynamicFieldNames = new Set(
        dynamicFields
          .filter(
            ({ is_list_display, is_active }) => is_list_display && is_active,
          )
          .map((f) => f.name),
      );

      const sanitizedKeys = visibleKeys.filter(
        (key) =>
          allowedPropertyKeys.has(key) || activeDynamicFieldNames.has(key),
      );

      const property_field_names = sanitizedKeys.filter((key) =>
        allowedPropertyKeys.has(key),
      );

      const dynamics_field_names = sanitizedKeys.filter((key) =>
        activeDynamicFieldNames.has(key),
      );

      const response = await api.post(
        url,
        { property_field_names, dynamics_field_names },
        { responseType: 'blob' },
      );

      downloadFile(
        response.data,
        exportConfig.filenamePrefix || 'export',
        'csv',
      );
    });

    if (error) {
      Toast('error', error.message || t('Falha ao exportar dados.'));
      setLoading(false);
      return;
    }

    Toast('success', t('Dados exportados com sucesso.'));
    setLoading(false);
  };

  return (
    <CustomDataGrid
      data={parsedModule}
      columnsSettings={columnSettings}
      onClickRow={handleClickRow}
      showColumnsFilter
      gridId={moduleType}
      onExport={(visible) => handleExportExcel(visible, exportConfig)}
      exportLoading={loading}
    />
  );
};

interface IWithCountProps extends BoxProps {
  text: string;
  count: number;
}

export function WithCount({ text, count, ...rest }: IWithCountProps) {
  return (
    <Box
      {...rest}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        width: '100%',
        gap: 0.2,
        ...rest.sx,
      }}
    >
      <Typography
        variant="body2"
        component="span"
        sx={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </Typography>

      {count > 0 && (
        <Typography
          variant="caption"
          component="span"
          sx={{
            display: 'block',
            height: '20px',
            backgroundColor: '#f0f0f0',
            borderRadius: '40%',
            minWidth: '24px',
            px: 0.6,
          }}
        >
          +{count}
        </Typography>
      )}
    </Box>
  );
}
