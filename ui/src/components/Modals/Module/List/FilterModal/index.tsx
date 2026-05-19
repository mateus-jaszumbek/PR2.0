'use client';

import { ReactNode } from 'react';
import { FieldValues, UseFormReset } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import ModuleCustomerDataFilter from '@/components/Modals/Module/List/FilterModal/CustomerData';
import ModuleDatesFilter from '@/components/Modals/Module/List/FilterModal/DatesFilter';
import ModulePartnerDataFilter from '@/components/Modals/Module/List/FilterModal/PartnerData';
import ModuleEvolutionFilter from '@/components/Modals/Module/List/FilterModal/StageEvolutionFilter';
import ModuleStageFilter from '@/components/Modals/Module/List/FilterModal/StagesFilter';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { WorkflowGroup } from '@/types/api/workflowGroups';
import { parseLocalDate } from '@/utils';
import { formatModuleNumber } from '@/utils/module';
import { getModuleFilterSchema } from '@/validators/module';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close, ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  IconButton,
  InputBaseComponentProps,
  Modal,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface IModulesFilterModalProps {
  open: boolean;
  onClose: () => void;
  moduleType: 'contracts' | 'analysis';
  onSubmit: (values: FieldValues) => Promise<void>;
  filters: Record<string, string>;
}

enum ModuleFiltersEnum {
  ModuleData = 'module_data',
  CustomerData = 'customer_data',
  SellerData = 'seller_data',
  Step = 'step',
  Partner = 'partner',
  StepEvolution = 'step_evolution',
  Dates = 'dates',
}

const ModulesFilterModal = (props: IModulesFilterModalProps) => {
  const { onSubmit, onClose, open, moduleType, filters } = props;

  const { t } = useTranslation();

  const [workflowGroups, loadingWorkflowGroups] = useFirstDataFetch<
    WorkflowGroup[]
  >({
    url: `/api/workflow_groups/?module=${moduleType}`,
    onError: (error) => Toast('error', error.message),
  });

  const moduleFilters: Record<ModuleFiltersEnum, string> = {
    [ModuleFiltersEnum.ModuleData]: {
      contracts: t('Dados do contrato'),
      analysis: t('Dados da análise'),
    }[moduleType],
    [ModuleFiltersEnum.CustomerData]: t('Dados do cliente'),
    [ModuleFiltersEnum.SellerData]: t('Dados do responsável'),
    [ModuleFiltersEnum.Step]: t('Etapa'),
    [ModuleFiltersEnum.Partner]: t('Parceiro'),
    [ModuleFiltersEnum.StepEvolution]: t('Evolução das etapas'),
    [ModuleFiltersEnum.Dates]: t('Datas'),
  };

  const filtersComponents: Record<ModuleFiltersEnum, ReactNode> = {
    [ModuleFiltersEnum.ModuleData]: (
      <ModuleDataFilter moduleType={moduleType} />
    ),
    [ModuleFiltersEnum.CustomerData]: <ModuleCustomerDataFilter />,
    [ModuleFiltersEnum.SellerData]: (
      <CustomTextField
        label={t('Nome do responsável')}
        name="responsible_user__name"
        fullWidth
      />
    ),
    [ModuleFiltersEnum.Step]: (
      <ModuleStageFilter
        workflowGroups={workflowGroups || []}
        isLoadingGroups={loadingWorkflowGroups}
      />
    ),
    [ModuleFiltersEnum.Partner]: <ModulePartnerDataFilter />,
    [ModuleFiltersEnum.StepEvolution]: (
      <ModuleEvolutionFilter
        workflowGroups={workflowGroups || []}
        isLoadingGroups={loadingWorkflowGroups}
      />
    ),
    [ModuleFiltersEnum.Dates]: <ModuleDatesFilter />,
  };

  const filtersGroups = Object.keys(moduleFilters) as ModuleFiltersEnum[];

  const submitOnlyExistingValues = async (values: FieldValues) => {
    if (values.number) values.number = `${Number(values.number) || ''}`;
    if (values.analysis__number) {
      values.analysis__number = `${Number(values.analysis__number) || ''}`;
    }

    const _values = Object.entries(values).reduce(
      (acc, [key, value]) => {
        if (Array.isArray(value)) {
          if (value.length > 0) acc[key] = value.join(',');
        } else if (!!value) {
          acc[key] = value;
        }
        return acc;
      },
      {} as Record<string, string>,
    );

    await onSubmit(_values);
  };

  const handleReset = (resetFn: UseFormReset<FieldValues>) => {
    return () => {
      resetFn({});
      onSubmit({});
      onClose();
    };
  };

  const defaultValues = {
    ...filters,
    number: formatModuleNumber(filters.number || ''),
    analysis__number: formatModuleNumber(filters.analysis__number || ''),
    company_partner: Number(filters.company_partner) || null,
    company_partner__contact: Number(filters.company_partner__contact) || null,
    current_stage: filters.current_stage?.split(','),
    latest_evolution__from_stage:
      Number(filters.latest_evolution__from_stage) || null,
    latest_evolution__to_stage:
      Number(filters.latest_evolution__to_stage) || null,
    latest_evolution__created_at__gte: parseLocalDate(
      filters.latest_evolution__created_at__gte,
    ),
    latest_evolution__created_at__lte: parseLocalDate(
      filters.latest_evolution__created_at__lte,
    ),
    created_at__gte: parseLocalDate(filters.created_at__gte),
    created_at__lte: parseLocalDate(filters.created_at__lte),
  };

  const schema = getModuleFilterSchema();

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <CustomForm
        onSubmit={submitOnlyExistingValues}
        defaultValues={defaultValues}
        resolver={zodResolver(schema)}
        sx={{
          backgroundColor: 'background.paper',
          width: 'min(950px, 100%)',
          maxHeight: { xs: '100%', md: '90%' },
          height: { xs: '100%', md: 'fit-content' },
          borderRadius: { md: 3.5 },
          py: 2.5,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {({ reset, formState: { isSubmitting } }) => (
          <>
            <IconButton
              onClick={onClose}
              sx={{
                width: 'fit-content',
                alignSelf: 'end',
                transform: 'translate(-8px, -12px)',
              }}
              size="small"
            >
              <Close />
            </IconButton>

            <Box
              sx={{
                mt: 1,
                display: 'flex',
                justifyContent: 'space-between',
                boxShadow: '0px 1px 1px 0px #0000001A',
                px: 2.5,
                pb: 1,
                width: 'calc(100%)',
                transform: 'translateY(-12px)',
              }}
            >
              <Typography variant="h6">{t('Filtros')}</Typography>
              <Button onClick={handleReset(reset)}>{t('Limpar todos')}</Button>
            </Box>

            <Box
              sx={{
                maxHeight: '100%',
                overflowY: 'auto',
                scrollbarWidth: 'thin',
                px: 2.5,
                mb: 2,
              }}
            >
              {filtersGroups.map((filterGroup) => (
                <Accordion
                  key={filterGroup}
                  sx={{ '&:before': { display: 'none' } }}
                  elevation={0}
                  defaultExpanded
                  disableGutters
                >
                  <AccordionSummary
                    expandIcon={<ExpandMore color="primary" />}
                    sx={{
                      flexDirection: 'row-reverse',
                      gap: 1,
                      p: 0,
                      '.MuiAccordionSummary-content': {
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        m: '0',
                      },
                    }}
                  >
                    <Typography color="primary" variant="subtitle2">
                      {moduleFilters[filterGroup]}
                    </Typography>
                  </AccordionSummary>

                  <AccordionDetails sx={{ p: 0, pb: 2 }}>
                    {filtersComponents[filterGroup]}
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>

            <Box
              sx={{
                flex: 1,
                alignSelf: { md: 'end' },
                width: { xs: '100%', md: 'calc(396px + 20px)' },
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: { xs: 'flex-end', md: 'center' },
                gap: 2,
                px: 2.5,
                pt: 2,
                boxShadow: { xs: '0px 0px 4px 0px #00000040', md: 'none' },
              }}
            >
              <Button
                variant="outlined"
                onClick={() => {
                  reset();
                  onClose();
                }}
                fullWidth
              >
                {t('Cancelar')}
              </Button>

              <Button
                loading={isSubmitting}
                type="submit"
                variant="contained"
                fullWidth
              >
                {t('Pesquisar')}
              </Button>
            </Box>
          </>
        )}
      </CustomForm>
    </Modal>
  );
};

interface IModuleDataFilterProps {
  moduleType: 'contracts' | 'analysis';
}

const ModuleDataFilter = ({ moduleType }: IModuleDataFilterProps) => {
  const { t } = useTranslation();

  const mdSize = moduleType === 'contracts' ? 6 : 12;

  const formatValue = (value: string) => {
    if (!value.startsWith('0')) return value.slice(0, 10).padStart(10, '0');
    return value.replace(/\D/g, '').padStart(10, '0').slice(-10);
  };

  const slotProps = {
    input: {
      inputComponent: (p: InputBaseComponentProps) => (
        <input
          {...p}
          onChange={(event) => {
            event.target.value = formatValue(event.target.value);
            p.onChange?.(event);
          }}
          onFocus={(e) =>
            setTimeout(() => {
              e.target.selectionStart = e.target.value.length;
            }, 0)
          }
        />
      ),
    },
  };

  return (
    <Grid container columns={12} spacing={2.5}>
      {moduleType === 'contracts' && (
        <Grid size={{ xs: 12, md: mdSize }}>
          <CustomTextField
            label={t('Número do contrato')}
            name="number"
            slotProps={slotProps}
            fullWidth
          />
        </Grid>
      )}

      <Grid size={{ xs: 12, md: mdSize }}>
        <CustomTextField
          label={t('Número da análise')}
          name={moduleType === 'contracts' ? 'analysis__number' : 'number'}
          slotProps={slotProps}
          fullWidth
        />
      </Grid>
    </Grid>
  );
};

export default ModulesFilterModal;
