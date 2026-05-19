'use client';

import { useFormContext, Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { WorkflowGroup } from '@/types/api/workflowGroups';
import { formatWorkflowPositionCode } from '@/utils/module';
import {
  Box,
  Button,
  Checkbox,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Skeleton,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface IModuleStageFilterProps {
  workflowGroups: WorkflowGroup[];
  isLoadingGroups: boolean;
}

const ModuleStageFilter = (props: IModuleStageFilterProps) => {
  const { isLoadingGroups, workflowGroups } = props;

  const { t } = useTranslation();
  const { setValue, watch } = useFormContext();

  const stages =
    workflowGroups?.flatMap((group) =>
      group.stages.map((stage) => ({
        stageId: stage.id,
        name: stage.name,
        code: formatWorkflowPositionCode(group.position, stage.position),
      })),
    ) || [];

  const hasSelectedStages =
    stages.length > 0 && (watch('current_stage')?.length || 0) > 0;

  const middleIndex = Math.ceil(stages.length / 2);
  const firstList = stages.slice(0, middleIndex);
  const secondList = stages.slice(middleIndex);

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        <Typography sx={{ my: 2 }}>{t('Selecione a(s) etapa(s)')}</Typography>

        <Button
          sx={{ px: 1, height: 'min-content' }}
          onClick={() => setValue('current_stage', [])}
          disabled={!hasSelectedStages}
        >
          {t('Desmarcar todas')}
        </Button>
      </Box>

      {!isLoadingGroups && stages.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          {t('Nenhuma etapa disponível')}
        </Typography>
      )}

      <Grid container columns={12} spacing={0} columnSpacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          {isLoadingGroups && <Skeleton variant="rectangular" height="200px" />}
          {!isLoadingGroups && <StagesList stages={firstList} />}
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          {isLoadingGroups && <Skeleton variant="rectangular" height="200px" />}
          {!isLoadingGroups && <StagesList stages={secondList} />}
        </Grid>
      </Grid>
    </Box>
  );
};

interface IStagesListProps {
  stages: {
    stageId: number;
    name: string;
    code: string;
  }[];
}

const StagesList = ({ stages }: IStagesListProps) => {
  const { control } = useFormContext();

  return (
    <Controller
      name="current_stage"
      control={control}
      defaultValue={[]}
      render={({ field }) => {
        const { value, onChange } = field;

        const handleToggle = (id: string) => {
          const newValue = value.includes(id)
            ? value.filter((item: string) => item !== id)
            : [...value, id];
          onChange(newValue);
        };

        return (
          <List sx={{ width: '100%', py: 0 }}>
            {stages.map(({ stageId, code, name }) => (
              <ListItem key={stageId} disablePadding>
                <ListItemButton
                  onClick={() => handleToggle(String(stageId))}
                  sx={{ px: 0.25, py: 0, gap: 0.2 }}
                  dense
                >
                  <ListItemIcon sx={{ minWidth: 'auto' }}>
                    <Checkbox
                      edge="start"
                      checked={value.includes(String(stageId))}
                      tabIndex={-1}
                      disableRipple
                      inputProps={{ 'aria-labelledby': `label-${code}` }}
                    />
                  </ListItemIcon>
                  <ListItemText
                    id={`label-${code}`}
                    primary={`${code} - ${name}`}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        );
      }}
    />
  );
};

export default ModuleStageFilter;
