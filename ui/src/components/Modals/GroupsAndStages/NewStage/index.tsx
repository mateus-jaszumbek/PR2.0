'use client';
import { useEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { IOSSwitch } from '@/components/IOSSwitch';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICommunication } from '@/types/api/communications';
import { ICompany } from '@/types/api/companies';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';
import { handleErrorAsync } from '@/utils/handlers';
import { newWorkflowStageSchema } from '@/validators/newWorkflowStage';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close } from '@mui/icons-material';
import {
  Box,
  Typography,
  Button,
  Modal,
  IconButton,
  MenuItem,
  FormControlLabel,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface NewStageModalProps {
  open: boolean;
  onClose: () => void;
  groups: WorkflowGroup[];
  module: 'analysis' | 'contracts';
  onStageCreated?: (
    newStage: WorkflowStage,
    groupId: number,
    updatedStages?: WorkflowStage[],
  ) => void;
  stage?: WorkflowStage | null;
  onLoading: (loading: boolean) => void;
}

export default function NewStageModal(props: NewStageModalProps) {
  const { open, onClose, groups, module, onStageCreated, stage, onLoading } =
    props;

  const { t } = useTranslation();
  const { user, updateUserCompany } = useAuth();
  const company = user?.membership.company;
  const isCompanyLastStage = Boolean(
    stage && company?.[`last_${module}_stage`] === stage.id,
  );

  const [lastStage, setLastStage] = useState(isCompanyLastStage);

  const updateCompanyLastStage = async (stageId: number) => {
    if (!company) return;

    const latestStageId = company[`last_${module}_stage`] || 0;
    const isCurrentLastStage = latestStageId === stageId;

    if (lastStage === isCurrentLastStage) return;

    const [updatedCompany, error] = await handleErrorAsync(async () => {
      const url = `/api/companies/${company.id}/`;
      const payload = { [`last_${module}_stage`]: lastStage ? stageId : null };
      const { data } = await api.patch<ICompany>(url, payload);
      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    updateUserCompany(updatedCompany);
    setLastStage(false);
  };

  const updateStagesPositions = async (
    stages: WorkflowStage[],
    from: number,
    to: number,
    currentStageId: number,
  ) => {
    if (from === to) return;
    const updates: Promise<any>[] = [];
    if (from < to) {
      stages.forEach((stage: WorkflowStage) => {
        if (
          stage.id !== currentStageId &&
          stage.position > from &&
          stage.position <= to
        ) {
          updates.push(
            api.put(`/api/workflow_stages/${stage.id}/`, {
              ...stage,
              position: stage.position - 1,
              communications: Array.isArray(stage.communications)
                ? (stage.communications as Array<number | ICommunication>).map(
                    (c: number | ICommunication) =>
                      typeof c === 'object' && c !== null ? c.id : c,
                  )
                : [],
            }),
          );
        }
      });
    } else {
      stages.forEach((stage: WorkflowStage) => {
        if (
          stage.id !== currentStageId &&
          stage.position >= to &&
          stage.position < from
        ) {
          updates.push(
            api.put(`/api/workflow_stages/${stage.id}/`, {
              ...stage,
              position: stage.position + 1,
              communications: Array.isArray(stage.communications)
                ? (stage.communications as Array<number | ICommunication>).map(
                    (c: number | ICommunication) =>
                      typeof c === 'object' && c !== null ? c.id : c,
                  )
                : [],
            }),
          );
        }
      });
    }
    await Promise.all(updates);
  };

  const handleSubmitForm = async (values: FieldValues) => {
    onLoading(true);

    if (stage && stage.id) {
      const selectedGroup = groups.find(
        (g: WorkflowGroup) => g.id === Number(values.group),
      );
      const stages = selectedGroup?.stages || [];
      const from = stage.position;
      const to = Number(values.position);

      try {
        await updateStagesPositions(stages, from, to, stage.id);
        const [data, error] = await handleErrorAsync(async () => {
          const communicationsIds = Array.isArray(stage.communications)
            ? (stage.communications as Array<number | ICommunication>).map(
                (c) => (typeof c === 'object' && c !== null ? c.id : c),
              )
            : [];
          const response = await api.put<WorkflowStage>(
            `/api/workflow_stages/${stage.id}/`,
            { ...values, communications: communicationsIds },
          );

          return response.data;
        }).finally(() => onLoading(false));

        if (error) {
          Toast('error', error.message);
          return;
        }

        let updatedStages = stages.map((s) => {
          if (s.id === stage.id) {
            return { ...s, ...values, position: to };
          }
          if (from < to && s.position > from && s.position <= to) {
            return { ...s, position: s.position - 1 };
          }
          if (from > to && s.position >= to && s.position < from) {
            return { ...s, position: s.position + 1 };
          }
          return s;
        });
        updatedStages = updatedStages.sort((a, b) => a.position - b.position);

        await updateCompanyLastStage(data.id);

        Toast('success', t('Etapa atualizada com sucesso!'));
        onStageCreated?.(data, values.group, updatedStages);
      } catch {
        Toast('error', t('Erro ao atualizar posições das etapas.'));
        onLoading(false);
        return;
      }
    } else {
      const selectedGroup = groups.find(
        (group: WorkflowGroup) => group.id === Number(values.group),
      );
      const stages = selectedGroup?.stages || [];
      const insertPosition = Number(values.position);
      const updates: Promise<any>[] = [];
      stages.forEach((stage: WorkflowStage) => {
        if (stage.position >= insertPosition) {
          updates.push(
            api.put(`/api/workflow_stages/${stage.id}/`, {
              ...stage,
              position: stage.position + 1,
              communications: Array.isArray(stage.communications)
                ? (stage.communications as Array<number | ICommunication>).map(
                    (c: number | ICommunication) =>
                      typeof c === 'object' && c !== null ? c.id : c,
                  )
                : [],
            }),
          );
        }
      });
      if (updates.length > 0) {
        await Promise.all(updates);
      }
      const [data, error] = await handleErrorAsync(async () => {
        const payload = { ...values, communications: [] };
        const { data } = await api.post<WorkflowStage>(
          '/api/workflow_stages/',
          payload,
        );
        return data;
      }).finally(() => onLoading(false));

      if (error) {
        Toast('error', error.message);
        return;
      }

      let updatedStages = [
        ...stages.map((stage) =>
          stage.position >= insertPosition
            ? { ...stage, position: stage.position + 1 }
            : stage,
        ),
        { ...data, position: insertPosition },
      ];
      updatedStages = updatedStages.sort((a, b) => a.position - b.position);

      await updateCompanyLastStage(data.id);

      Toast('success', t('Etapa adicionada com sucesso!'));
      onStageCreated?.(data, values.group, updatedStages);
    }

    onLoading(false);
    onClose();
  };

  useEffect(() => {
    setLastStage((prev) => {
      if (prev === isCompanyLastStage) return prev;
      return isCompanyLastStage;
    });
  }, [isCompanyLastStage]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box
        sx={{
          width: 950,
          height: '80%',
          borderRadius: 3,
          bgcolor: 'background.paper',
          boxShadow: 24,
          p: 3,
          position: 'relative',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Typography sx={{ fontSize: '20px', fontWeight: 'medium' }}>
            {stage && stage.id ? 'Editar etapa' : 'Nova etapa'}
          </Typography>
          <IconButton sx={{ p: 0 }} color="inherit" onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
        <CustomForm
          onSubmit={handleSubmitForm}
          resolver={zodResolver(newWorkflowStageSchema)}
          defaultValues={{
            group: stage?.group || '',
            name: stage?.name || '',
            description: stage?.description || '',
            deadline_days: stage?.deadline_days || '',
            progress_percent: stage?.progress_percent || '',
            module: module,
            position: stage?.position || '',
          }}
          display="flex"
          flexDirection="column"
          flex={1}
          gap={2}
        >
          {({ formState, watch }) => {
            const selectedGroupId = watch('group');
            const selectedGroup = groups.find(
              (group) => group.id === Number(selectedGroupId),
            );
            const totalStages = selectedGroup?.stages?.length || 0;
            const maxPositions =
              stage && stage.id ? totalStages : totalStages + 1;
            const positionOptions = selectedGroup
              ? Array.from({ length: maxPositions }, (_, i) => i + 1)
              : [];

            return (
              <>
                <Box sx={{ mt: 2 }}>
                  <Grid container spacing={6}>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Grupo
                      </Typography>
                      <CustomSelect
                        name="group"
                        label="Selecione o grupo"
                        fullWidth
                        variant="standard"
                        disabled={!!(stage && stage.id)}
                        MenuProps={{
                          PaperProps: {
                            sx: { width: 250 },
                          },
                        }}
                      >
                        {(stage && stage.id
                          ? groups
                          : groups.filter((g) => g.is_active)
                        ).map((g) => (
                          <MenuItem key={g.id} value={g.id}>
                            {g.name}
                          </MenuItem>
                        ))}
                      </CustomSelect>
                    </Grid>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Nome da etapa
                      </Typography>
                      <CustomTextField
                        name="name"
                        label="Defina um nome para a etapa"
                        fullWidth
                        variant="standard"
                      />
                    </Grid>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Descrição
                      </Typography>
                      <CustomTextField
                        name="description"
                        label="Escreva uma descrição sobre a etapa"
                        fullWidth
                        variant="standard"
                      />
                    </Grid>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Posição
                      </Typography>
                      <CustomSelect
                        name="position"
                        label="Selecione a posição"
                        fullWidth
                        variant="standard"
                        disabled={!selectedGroup}
                      >
                        {positionOptions.map((pos) => (
                          <MenuItem key={pos} value={pos}>
                            {pos}
                          </MenuItem>
                        ))}
                      </CustomSelect>
                    </Grid>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Prazo (dias)
                      </Typography>
                      <CustomTextField
                        name="deadline_days"
                        label="Dias válidos desta etapa"
                        fullWidth
                        variant="standard"
                      />
                    </Grid>
                    <Grid size={6}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        Porcentagem de progresso
                      </Typography>
                      <CustomTextField
                        name="progress_percent"
                        label="Porcentagem de progresso"
                        fullWidth
                        variant="standard"
                      />
                    </Grid>

                    <Grid size={12}>
                      <FormControlLabel
                        control={<IOSSwitch />}
                        checked={lastStage}
                        onChange={(_, checked) => setLastStage(checked)}
                        label={t('Definir como etapa final')}
                        sx={{ m: 'auto' }}
                        slotProps={{
                          typography: { variant: 'body2', sx: { ml: 1 } },
                        }}
                      />
                    </Grid>
                  </Grid>

                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 24,
                      right: 24,
                      display: 'flex',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <Button
                      variant="contained"
                      color="primary"
                      type="submit"
                      sx={{ width: 190 }}
                      disabled={formState.isSubmitting}
                    >
                      Salvar
                    </Button>
                  </Box>
                </Box>
              </>
            );
          }}
        </CustomForm>
      </Box>
    </Modal>
  );
}
