'use client';

import { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import StepOver from '@/components/Icon/StepOver';
import InformationRows from '@/components/InformationRows';
import {
  getWorkflowLabel,
  NumberTag,
  ProgressBar,
} from '@/components/Module/List';
import { WithCount } from '@/components/Module/List/DataGrid';
import { useAuth } from '@/contexts/AuthContext';
import { ModuleType } from '@/contexts/Module/ModuleForm';
import { CustomerListItem } from '@/types/api/customers';
import { IModule } from '@/types/api/module';
import { formatPhoneNumber, formatShortDate } from '@/utils';
import { cpfMask } from '@/utils/masks';
import {
  AssessmentOutlined,
  CalendarMonth,
  CategoryOutlined,
  DeleteForeverTwoTone,
  DocumentScannerOutlined,
  EmailOutlined,
  PersonOutline,
  PhoneOutlined,
} from '@mui/icons-material';
import { Box, IconButton, SvgIconTypeMap, Typography } from '@mui/material';
import { OverridableComponent } from '@mui/material/OverridableComponent';

type ModuleForCard = IModule | CustomerListItem;

interface IListCardProps<T extends ModuleForCard> {
  module: T;
  moduleType?: ModuleType;
  onClickCard?: (row: T) => void;
  onOpenAnalysis?: (row: T) => void;
  onOpenDelete?: (row: T) => void;
}

export const ModuleCard = <T extends ModuleForCard>({
  module,
  onClickCard,
  moduleType,
  onOpenAnalysis,
  onOpenDelete,
}: IListCardProps<T>) => {
  const created_at = (module as IModule).created_at as string;
  const { t } = useTranslation();
  const { user } = useAuth();

  const getFieldValue = (fieldName: string) => {
    const dynamicField = module.dynamic_values.find(
      (dynamic) =>
        typeof dynamic.field !== 'number' && dynamic.field.name === fieldName,
    );
    return dynamicField ? dynamicField.value : '';
  };

  const labels = {
    ['customers']: { label: t('Cliente'), Icon: PersonOutline },
    ['cpf']: { label: t('CPF'), Icon: DocumentScannerOutlined },
    ['created_at']: { label: t('Dt. inclusão'), Icon: CalendarMonth },
    ['group']: { label: t('Grupo'), Icon: CategoryOutlined },
    ['stage']: { label: t('Etapa'), Icon: StepOver },
    ['phone']: { label: t('Celular'), Icon: PhoneOutlined },
    ['email']: { label: t('E-mail'), Icon: EmailOutlined },
  };

  const defaultRows = (() => {
    const m = module as IModule;
    return [
      {
        label: <LabelledIcon {...labels['customers']} />,
        value: (() => {
          const name = m.customers?.[0]?.name || '';
          const count = (m.customers?.length || 1) - 1;
          return (
            <Box
              display="flex"
              justifyContent="flex-end"
              sx={{ maxWidth: '90%' }}
            >
              <WithCount text={name} count={count} />
            </Box>
          );
        })(),
      },
      {
        label: <LabelledIcon {...labels['cpf']} />,
        value: (() => {
          const cpf = cpfMask(m.customers?.[0]?.cpf || '');
          const count = (m.customers?.length || 1) - 1;
          return (
            <Box
              display="flex"
              justifyContent="flex-end"
              sx={{ maxWidth: '90%' }}
            >
              <WithCount text={cpf} count={count} />
            </Box>
          );
        })(),
      },
      {
        label: <LabelledIcon {...labels['created_at']} />,
        value: formatShortDate(created_at, user?.language_preference),
      },
      {
        label: <LabelledIcon {...labels['group']} />,
        value: (module as IModule).current_group && (
          <Box
            display="flex"
            justifyContent="flex-end"
            sx={{ maxWidth: '90%' }}
          >
            <Typography
              variant="body2"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {getWorkflowLabel((module as IModule).current_group)}
            </Typography>
          </Box>
        ),
      },
      {
        label: <LabelledIcon {...labels['stage']} />,
        value: (module as IModule).current_stage && (
          <Box
            display="flex"
            justifyContent="flex-end"
            sx={{ maxWidth: '90%' }}
          >
            <Typography
              variant="body2"
              sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {getWorkflowLabel((module as IModule).current_stage)}
            </Typography>
          </Box>
        ),
      },
    ];
  })();

  const customersRows = [
    {
      label: <LabelledIcon {...labels['cpf']} />,
      value: cpfMask(getFieldValue('CPF') || ''),
    },
    {
      label: <LabelledIcon {...labels['email']} />,
      value: (
        <Box display="flex" justifyContent="flex-end" sx={{ maxWidth: '90%' }}>
          <Typography
            variant="body2"
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {getFieldValue('E-mail') || ''}
          </Typography>
        </Box>
      ),
    },
    {
      label: <LabelledIcon {...labels['phone']} />,
      value: formatPhoneNumber(getFieldValue('Celular') || ''),
    },
  ];

  const rows = moduleType === 'customer' ? customersRows : defaultRows;

  const stopPropagationAndExecute = (callback: () => void) => {
    return (e: MouseEvent) => {
      e.stopPropagation();
      callback();
    };
  };

  return (
    <Box
      onClick={() => onClickCard?.(module)}
      sx={{
        border: '1px solid #0000001A',
        p: 2,
        borderRadius: 3,
        width: '100%',
        cursor: 'pointer',
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center">
        {moduleType !== 'customer' && (
          <>
            <NumberTag number={(module as IModule).number || '0'} />

            <Box sx={{ width: '20%' }}>
              <ProgressBar
                progress={
                  (module as IModule).current_stage?.progress_percent || 0
                }
              />
            </Box>
          </>
        )}

        {moduleType === 'customer' && (
          <>
            <Typography
              variant="body1"
              color="primary"
              fontWeight={600}
              sx={{
                maxWidth: '80%',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {getFieldValue('Nome completo')}
            </Typography>

            <Box display="flex">
              <IconButton
                size="small"
                color="primary"
                onClick={stopPropagationAndExecute(() =>
                  onOpenAnalysis?.(module),
                )}
              >
                <AssessmentOutlined fontSize="small" />
              </IconButton>

              <IconButton
                size="small"
                onClick={stopPropagationAndExecute(() =>
                  onOpenDelete?.(module),
                )}
              >
                <DeleteForeverTwoTone fontSize="small" />
              </IconButton>
            </Box>
          </>
        )}
      </Box>

      <InformationRows sx={{ mt: 2 }} rows={rows} />
    </Box>
  );
};

interface ILabelledIconProps {
  Icon: OverridableComponent<SvgIconTypeMap<{}, 'svg'>>;
  label: string;
}

function LabelledIcon({ Icon, label }: ILabelledIconProps) {
  return (
    <Box display="flex" gap={0.5} sx={{ color: 'text.secondary' }}>
      <Icon sx={{ fontSize: '18px' }} />
      <Typography
        component="span"
        variant="body2"
        sx={{ whiteSpace: 'nowrap' }}
      >
        {label}
      </Typography>
    </Box>
  );
}
