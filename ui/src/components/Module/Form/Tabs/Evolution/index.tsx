'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import EvolveStage from '@/components/Module/Form/Tabs/Evolution/EvolveStage';
import { useModuleEvolutionLogs } from '@/components/Module/Form/Tabs/Evolution/hooks';
import InsertNote from '@/components/Module/Form/Tabs/Evolution/InsertNote';
import ModuleEvolutionLogs from '@/components/Module/Form/Tabs/Evolution/Logs';
import WorkflowStageInfo from '@/components/Module/Form/Tabs/Evolution/WorkflowStageInfo';
import { useLoading } from '@/contexts/LoadingContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModuleLog, ModuleLogType } from '@/types/api/module';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';
import { handleErrorAsync } from '@/utils/handlers';
import { Box, Button } from '@mui/material';

export type EvolveFormState = {
  group: WorkflowGroup | null;
  stage: WorkflowStage | null;
  reason: string;
  note: string;
  send_communications: boolean;
};

interface IModuleLogResponse
  extends Omit<IModuleLog, 'from_stage' | 'to_stage'> {
  from_stage: number | null;
  to_stage: number | null;
}

const EvolutionTab = () => {
  const { t } = useTranslation();
  const { module, moduleType, updateModule } = useModulesForm();

  const { moduleLogs, isFetchingLogs, onFilterLogs, setModuleLogs } =
    useModuleEvolutionLogs();

  const { setIsLoading } = useLoading();
  const [formState, setFormState] = useState<EvolveFormState>({
    group: null,
    stage: null,
    send_communications: false,
    reason: '',
    note: '',
  });

  const updateFormState = (updated: Partial<EvolveFormState>) => {
    setFormState((prev) => ({ ...prev, ...updated }));
  };

  const moduleMap = {
    analysis: 'analysis',
    contracts: 'contract',
    customer: 'customer',
  }[moduleType];
  const endpoint = `/api/${moduleMap}_logs/`;

  const createPayload = (
    type: ModuleLogType,
    payload: Record<string, unknown>,
  ) => ({ ...payload, [moduleMap]: module?.id, type });

  const createEvolutionLog = async () => {
    const [response, error] = await handleErrorAsync(async () => {
      const payload = createPayload(ModuleLogType.Evolution, {
        from_stage: module?.current_stage?.id || null,
        to_stage: formState.stage?.id,
        reason: formState.reason,
        send_communications: formState.send_communications,
      });
      const { data } = await api.post<IModuleLogResponse>(endpoint, payload);
      return data;
    });

    if (error) throw new Error(error.message);

    const newLog = {
      ...response,
      from_stage: module?.current_stage || null,
      to_stage: formState.stage || null,
    };
    setModuleLogs((prev) => [newLog, ...prev]);

    const currentDeadlineAt = new Date().setDate(
      new Date().getDate() + formState.stage!.deadline_days,
    );

    updateModule((prev) => ({
      ...prev,
      current_group: formState.group,
      current_stage: formState.stage,
      current_reason: formState.reason,
      current_deadline_at: new Date(currentDeadlineAt).toISOString(),
      current_progress_percent: formState.stage?.progress_percent
        ? String(formState.stage.progress_percent)
        : null,
    }));

    updateFormState({ group: null, stage: null, reason: '' });
    Toast('success', t('A etapa foi evoluída com sucesso!'));
  };

  const createNoteLog = async () => {
    const [res, error] = await handleErrorAsync(async () => {
      const payload = createPayload(ModuleLogType.Note, {
        note: formState.note,
      });
      const { data } = await api.post<IModuleLogResponse>(endpoint, payload);
      return data;
    });

    if (error) throw new Error(error.message);

    const newLog = { ...res, from_stage: null, to_stage: null };
    setModuleLogs((prev) => [newLog, ...prev]);

    updateFormState({ note: '' });
    Toast('success', t('A anotação foi adicionada com sucesso!'));
  };

  const handleSubmit = async () => {
    const promises: Promise<void>[] = [];

    if (!formState.stage && !formState.note) {
      Toast(
        'error',
        t('Adicione pelo menos uma nova etapa ou insira uma anotação.'),
      );
      return;
    }

    if (formState.stage && formState.stage.id === module?.current_stage?.id) {
      const msg = t('A etapa selecionada deve ser diferente da etapa atual.');
      Toast('error', msg);
      return;
    }

    if (formState.note) promises.push(createNoteLog());
    if (formState.stage && formState.stage.id !== module?.current_stage?.id) {
      promises.push(createEvolutionLog());
    }
    setIsLoading(true);
    const [_, error] = await handleErrorAsync(
      async () => await Promise.all(promises),
    ).finally(() => setIsLoading(false));
    if (error) Toast('error', error.message);
  };

  return (
    <Box
      sx={{
        flexGrow: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        pb: { xs: 2, md: 4 },
      }}
    >
      <WorkflowStageInfo />
      <EvolveStage onChange={updateFormState} formState={formState} />
      <InsertNote onChange={updateFormState} formState={formState} />
      <ModuleEvolutionLogs
        logs={moduleLogs}
        isFetching={isFetchingLogs}
        onFilterChange={onFilterLogs}
      />

      <Box
        sx={{
          flexGrow: 1,
          width: { xs: '100%', md: '190px' },
          alignSelf: { md: 'end' },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'end',
        }}
      >
        <Button variant="contained" onClick={handleSubmit} fullWidth>
          {t('Salvar')}
        </Button>
      </Box>
    </Box>
  );
};

export default EvolutionTab;
