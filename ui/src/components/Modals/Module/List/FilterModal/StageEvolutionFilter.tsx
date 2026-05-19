'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { CustomFormDatePicker } from '@/components/Modals/Module/List/FilterModal/DatesFilter';
import { WorkflowGroup } from '@/types/api/workflowGroups';
import { formatWorkflowPositionCode } from '@/utils/module';
import { Autocomplete, Skeleton, TextField } from '@mui/material';
import Grid from '@mui/material/Grid2';

interface IModuleEvolutionFilterProps {
  workflowGroups: WorkflowGroup[];
  isLoadingGroups: boolean;
}

const ModuleEvolutionFilter = (props: IModuleEvolutionFilterProps) => {
  const { isLoadingGroups, workflowGroups } = props;

  const { t } = useTranslation();
  const { control, watch } = useFormContext();

  const stages =
    workflowGroups?.flatMap((group) =>
      group.stages.map((stage) => ({
        id: stage.id,
        name: stage.name,
        code: formatWorkflowPositionCode(group.position, stage.position),
      })),
    ) || [];

  const initialDate = watch('latest_evolution__created_at__gte');
  const endDate = watch('latest_evolution__created_at__lte');

  const minDateForEnd =
    initialDate && !isNaN(new Date(initialDate).valueOf())
      ? new Date(initialDate)
      : undefined;

  const maxDateForInitial =
    endDate && !isNaN(new Date(endDate).valueOf())
      ? new Date(endDate)
      : new Date();

  const popperProps = {
    sx: { boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important' },
  };

  return (
    <Grid container columns={12} spacing={2.5}>
      <Grid size={{ xs: 12, md: 6 }}>
        {isLoadingGroups && <Skeleton variant="rectangular" height="80px" />}
        {!isLoadingGroups && (
          <Controller
            name="latest_evolution__from_stage"
            control={control}
            render={({ field: { value, onChange, ...field }, fieldState }) => (
              <Autocomplete
                {...field}
                disablePortal
                value={stages.find(({ id }) => id === Number(value)) ?? null}
                noOptionsText={t('Nenhum resultado encontrado')}
                options={stages}
                getOptionLabel={({ name, code }) => `${code} - ${name}`}
                renderInput={(p) => (
                  <TextField
                    {...p}
                    label={t('Saiu da etapa')}
                    variant="standard"
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                  />
                )}
                autoHighlight
                fullWidth
                isOptionEqualToValue={(option, value) => option.id === value.id}
                onChange={(_, newValue) => onChange(newValue?.id || null)}
                slotProps={{ popper: popperProps }}
              />
            )}
          />
        )}
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        {isLoadingGroups && <Skeleton variant="rectangular" height="80px" />}
        {!isLoadingGroups && (
          <Controller
            name="latest_evolution__to_stage"
            control={control}
            render={({ field: { value, onChange, ...field }, fieldState }) => (
              <Autocomplete
                {...field}
                disablePortal
                value={stages.find(({ id }) => id === Number(value)) ?? null}
                noOptionsText={t('Nenhum resultado encontrado')}
                options={stages}
                getOptionLabel={({ name, code }) => `${code} - ${name}`}
                renderInput={(p) => (
                  <TextField
                    {...p}
                    label={t('Entrou na etapa')}
                    variant="standard"
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                  />
                )}
                autoHighlight
                fullWidth
                isOptionEqualToValue={(option, value) => option.id === value.id}
                onChange={(_, newValue) => onChange(newValue?.id || null)}
                slotProps={{ popper: popperProps }}
              />
            )}
          />
        )}
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <CustomFormDatePicker
          name="latest_evolution__created_at__gte"
          label={t('Período inicial')}
          maxDate={maxDateForInitial}
        />
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <CustomFormDatePicker
          name="latest_evolution__created_at__lte"
          label={t('Período final')}
          minDate={minDateForEnd}
          maxDate={new Date()}
        />
      </Grid>
    </Grid>
  );
};

export default ModuleEvolutionFilter;
