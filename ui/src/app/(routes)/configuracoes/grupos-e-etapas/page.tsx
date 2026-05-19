'use client';
import { ChangeEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSearchParams } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CustomTable from '@/components/GroupsAndStages/CustomTable';
import type { TableRowType } from '@/components/GroupsAndStages/CustomTable';
import { IOSSwitch } from '@/components/IOSSwitch';
import NewStageModal from '@/components/Modals/GroupsAndStages/NewStage';
import NotificationSettingsModal from '@/components/Modals/GroupsAndStages/Notifications';
import ModalDefault from '@/components/Modals/ModalDefault';
import SaveStatusIndicator from '@/components/SaveStatusIndicator';
import WarningDesktop from '@/components/WarningDesktop';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import attention from '@/images/attention.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { ICommunication } from '@/types/api/communications';
import {
  WorkflowGroup as BaseWorkflowGroup,
  WorkflowStage,
} from '@/types/api/workflowGroups';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import {
  Add,
  DeleteOutlined,
  EditOutlined,
  KeyboardArrowDownOutlined,
  ExpandMore,
} from '@mui/icons-material';
import {
  Box,
  Button,
  ClickAwayListener,
  Grow,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  IconButton,
  TextField,
  Tooltip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
} from '@mui/material';
import { useMediaQuery } from '@mui/system';

type WorkflowGroup = BaseWorkflowGroup & {
  isEditing?: boolean;
};

type RowWithNewFlag = TableRowType & { isNew?: boolean };

const fetchGroupsByModule = async (
  label: string,
  setGroups: React.Dispatch<React.SetStateAction<WorkflowGroup[]>>,
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>,
) => {
  setIsLoading(true);
  const moduleParam = label === 'Módulo Análises' ? 'analysis' : 'contracts';
  const [data, error] = await handleErrorAsync(async () => {
    const response = await api.get<WorkflowGroup[]>(
      `api/workflow_groups/?module=${moduleParam}`,
    );
    return response.data;
  });
  if (error) {
    Toast('error', error.message);
    setIsLoading(false);
    return;
  }
  setGroups(data);
  setIsLoading(false);
};

export default function GroupsAndStagesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const { isLoading, setIsLoading } = useLoading();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const anchorRef = useRef<HTMLButtonElement>(null);

  const [openModuleOptions, setOpenModuleOptions] = useState(false);
  const [openNewStageModal, setOpenNewStageModal] = useState(false);
  const [selectedStage, setSelectedStage] = useState<WorkflowStage | null>(
    null,
  );

  const [openNotificationSettingsModal, setOpenNotificationSettingsModal] =
    useState(false);
  const [showNewGroupInput, setShowNewGroupInput] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupName, setEditingGroupName] = useState('');
  const [groups, setGroups] = useState<WorkflowGroup[]>([]);
  const [nameSelectedGroup, setNameSelectedGroup] = useState('');
  const [selectedStageCommunication, setSelectedStageCommunication] =
    useState<WorkflowStage>({ id: 0, name: '' } as WorkflowStage);
  const [isOpenDeleteGroup, setIsOpenDeleteGroup] = useState(false);
  const [isOpenDeleteStage, setIsOpenDeleteStage] = useState(false);
  const [idStageToDelete, setIdStageToDelete] = useState<number | null>(null);
  const [communications, setCommunications] = useState<ICommunication[]>([]);

  const company = user?.membership.company;
  const moduleOptions = [
    { label: 'Módulo Análises' },
    { label: 'Módulo Contratos' },
  ];

  const [selectedModule, setSelectedModule] = useState(() => {
    const initialModule = searchParams.get('module');

    const analysisLabel = moduleOptions[0].label;
    const contractsLabel = moduleOptions[1].label;

    if (initialModule) {
      return initialModule === 'analysis' ? analysisLabel : contractsLabel;
    }

    return analysisLabel;
  });

  const sortStages = (stages: WorkflowStage[] = []) => {
    return stages.sort((a, b) => {
      if (selectedModule === 'Módulo Análises') {
        if (a.id === company?.last_analysis_stage) return 1;
        if (b.id === company?.last_analysis_stage) return -1;
      }

      if (selectedModule === 'Módulo Contratos') {
        if (a.id === company?.last_contracts_stage) return 1;
        if (b.id === company?.last_contracts_stage) return -1;
      }

      return a.position - b.position;
    });
  };

  const isLastStage = (stageId: number) => {
    if (selectedModule === 'Módulo Análises') {
      return stageId === company?.last_analysis_stage;
    }
    if (selectedModule === 'Módulo Contratos') {
      return stageId === company?.last_contracts_stage;
    }
    return false;
  };

  const handleShowNewGroupInput = () => {
    setGroups((prev) =>
      prev.map((g) => (g.isEditing ? { ...g, isEditing: false } : g)),
    );
    setEditingGroupName('');
    setShowNewGroupInput(true);
  };

  const handleNewGroupNameChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNewGroupName(e.target.value);
  };

  const handleModuleToggle = () => {
    setOpenModuleOptions((prev) => !prev);
  };

  const handleModuleSelect = async (label: string) => {
    setSelectedModule(label);
    setOpenModuleOptions(false);
    await fetchGroupsByModule(label, setGroups, setIsLoading);
  };

  const handleCloseNotificationSettingsModal = () => {
    setSelectedStageCommunication({ id: 0, name: '' } as WorkflowStage);
    setOpenNotificationSettingsModal(false);
  };

  const handleOpenNotificationSettingsModal = (
    row: TableRowType,
    stage: WorkflowStage | null,
  ) => {
    setSelectedStageCommunication({
      id: (row as Record<string, any>)?.id,
      name: (row as Record<string, any>)?.stageName,
    } as WorkflowStage);
    setSelectedStage(stage);
    setOpenNotificationSettingsModal(true);
  };
  const handleCloseNewStageModal = () => {
    setOpenNewStageModal(false);
    setSelectedStage(null);
  };
  const handleOpenNewStageModal = (stage: WorkflowStage | null) => {
    setSelectedStage(stage);
    setOpenNewStageModal(true);
  };

  const searchStageClicked = (row: TableRowType) => {
    const idAction = Number((row as any).id);
    for (const group of groups) {
      const stage = (group.stages || []).find((s) => Number(s.id) === idAction);
      if (stage) return stage;
    }
    return null;
  };

  const handleStageCreated = (
    newStage: WorkflowStage,
    groupId: number,
    updatedStages?: WorkflowStage[],
  ) => {
    setGroups((prevGroups) =>
      prevGroups.map((group) => {
        if (group.id !== groupId) return group;
        if (updatedStages) {
          return { ...group, stages: updatedStages };
        }
        return {
          ...group,
          stages: group.stages
            ? group.stages.some((stage) => stage.id === newStage.id)
              ? group.stages.map((stage) =>
                  stage.id === newStage.id ? newStage : stage,
                )
              : [...group.stages, newStage]
            : [newStage],
        };
      }),
    );
  };

  const handleNewGroupKeyDown = async (e: KeyboardEvent<HTMLInputElement>) => {
    const editingGroup = groups.find((group: WorkflowGroup) => group.isEditing);
    const currentValue = editingGroup ? editingGroupName : newGroupName;
    if (e.key === 'Enter' && currentValue.trim()) {
      if (editingGroup) {
        setIsLoading(true);
        const [_, error] = await handleErrorAsync(async () => {
          await api.patch(`/api/workflow_groups/${editingGroup.id}/`, {
            name: currentValue.trim(),
          });
        });
        if (error) {
          Toast('error', error.message);
          setIsLoading(false);
          return;
        }
        setGroups((prev) =>
          prev.map((group: WorkflowGroup) =>
            group.id === editingGroup.id
              ? { ...group, name: currentValue.trim(), isEditing: false }
              : group,
          ),
        );
        setEditingGroupName('');
        setShowNewGroupInput(false);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const moduleParam =
        selectedModule === 'Módulo Análises' ? 'analysis' : 'contracts';
      const newGroup = {
        name: currentValue.trim(),
        is_active: true,
        module: moduleParam,
        position: groups.length + 1,
      };
      const [data, error] = await handleErrorAsync(async () => {
        const response = await api.post('/api/workflow_groups/', newGroup);
        return response.data;
      });
      if (error) {
        Toast('error', error.message);
        setIsLoading(false);
        return;
      }

      setGroups((prev) => [...prev, data]);
      setNewGroupName('');
      setShowNewGroupInput(false);
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (id: number) => {
    const group = groups.find((group) => group.id === id);
    if (!group) return;
    const updated = { ...group, is_active: !group.is_active };
    setIsLoading(true);
    const [_, error] = await handleErrorAsync(async () => {
      await api.put(`/api/workflow_groups/${id}/`, updated);
      setGroups((prev) =>
        prev.map((group) =>
          group.id === id ? { ...group, is_active: updated.is_active } : group,
        ),
      );
    });
    if (error) {
      Toast('error', error?.message || t('Erro ao atualizar grupo'));
    }
    setIsLoading(false);
  };

  const handleDeleteGroup = async (id: number) => {
    const groupToDelete = groups.find((group) => group.id === id);
    if (!groupToDelete) return;

    const deletedPosition = groupToDelete.position;

    setIsLoading(true);
    const [_, error] = await handleErrorAsync(async () => {
      await api.delete(`/api/workflow_groups/${id}/`);

      const groupsToUpdate = groups.filter(
        (group) => group.position > deletedPosition,
      );
      await Promise.all(
        groupsToUpdate.map((group) =>
          api.put(`/api/workflow_groups/${group.id}/`, {
            ...group,
            position: group.position - 1,
          }),
        ),
      );

      setGroups((prev) =>
        prev
          .filter((group) => group.id !== id)
          .map((group) =>
            group.position > deletedPosition
              ? { ...group, position: group.position - 1 }
              : group,
          ),
      );
    });
    if (error) {
      Toast('error', error?.message || t('Erro ao deletar grupo'));
      setIsLoading(false);
      return;
    }
    Toast('success', t('Grupo deletado com sucesso!'));
    setIsLoading(false);
    setIsOpenDeleteGroup(false);
  };

  const handleDeleteStage = async (idAction: number) => {
    const group = groups.find((group) =>
      (group.stages || []).some((stage) => Number(stage.id) === idAction),
    );
    if (!group) return;
    setIsLoading(true);
    const stageToDelete = group.stages.find(
      (stage) => Number(stage.id) === idAction,
    );
    if (!stageToDelete) return;
    const deletedPosition = stageToDelete.position;
    const stagesToUpdate = group.stages.filter(
      (stage) => stage.position > deletedPosition,
    );
    const [_, error] = await handleErrorAsync(
      async () => {
        await api.delete(`/api/workflow_stages/${idAction}/`);
        await Promise.all(
          stagesToUpdate.map((stage) =>
            api.put(`/api/workflow_stages/${stage.id}/`, {
              ...stage,
              position: stage.position - 1,
              communications: Array.isArray(stage.communications)
                ? (stage.communications as any[]).map((c: any) =>
                    typeof c === 'object' && c !== null ? c.id : c,
                  )
                : [],
            }),
          ),
        );
        const targetGroupId = group.id;
        setGroups((prev) =>
          prev.map((g) =>
            g.id === targetGroupId
              ? {
                  ...g,
                  stages: (g.stages || [])
                    .filter((stage) => Number(stage.id) !== idAction)
                    .map((stage) =>
                      stage.position > deletedPosition
                        ? { ...stage, position: stage.position - 1 }
                        : stage,
                    ),
                }
              : g,
          ),
        );
      },
      {
        biddenMessage: t(
          'Não é possível excluir a etapa, pois ela está vinculada a um histórico de evoluções',
        ),
      },
    );
    if (error) {
      Toast('error', error?.message || t('Erro ao deletar etapa'));
      setIsLoading(false);
      return;
    }

    Toast('success', t('Etapa deletada com sucesso!'));
    setIsLoading(false);
  };

  const fetchCommunications = async () => {
    setIsLoading(true);
    const [data, error] = await handleErrorAsync(async () => {
      const response = await api.get(
        `api/communications/?module=${selectedModule === 'Módulo Análises' ? 'analysis' : 'contracts'}`,
      );
      return response.data;
    });

    if (error) {
      Toast('error', error.message);
      setIsLoading(false);
      return;
    }
    setCommunications(data);
    setIsLoading(false);
  };

  const columnsGroups = [t('Grupo'), t('Ativo'), t('Editar'), t('Deletar')];
  const columnsStages = [
    t('Grupo'),
    t('Nome da etapa'),
    t('Descrição'),
    t('Posição'),
    t('Prazo (dias)'),
    t('Progresso %'),
    t('Notificação'),
    t('Editar'),
    t('Deletar'),
  ];

  const columnMapping = {
    [t('Grupo')]: 'name',
    [t('Nome da etapa')]: 'stageName',
    [t('Descrição')]: 'description',
    [t('Posição')]: 'position',
    [t('Prazo (dias)')]: 'deadline',
    [t('Progresso %')]: 'progress',
    [t('Notificação')]: 'notification',
    [t('Editar')]: 'edit',
  };

  const actionsMappingGroups = (row: TableRowType) => {
    const idAction = row.id;

    const hasStages = !!groups.find((group) => group.id === idAction)?.stages
      ?.length;

    const isNewRow =
      typeof row === 'object' &&
      'isNew' in (row as RowWithNewFlag) &&
      (row as RowWithNewFlag).isNew;

    const isPersistedId = typeof idAction === 'number';

    const canDelete = !isNewRow && isPersistedId && !hasStages;

    return {
      [t('Ativo')]: (
        <IconButton key="active" onClick={() => handleToggleActive(idAction)}>
          <IOSSwitch
            checked={
              groups.find((group) => group.id === idAction)?.is_active ?? false
            }
          />
        </IconButton>
      ),
      [t('Editar')]: (
        <IconButton
          key="edit"
          onClick={() => {
            const group = groups.find((group) => group.id === idAction);
            if (group) {
              setEditingGroupName(group.name);
              setNewGroupName('');
            }
            setShowNewGroupInput(false);
            setGroups((prev) =>
              prev.map((group) =>
                group.id === idAction ? { ...group, isEditing: true } : group,
              ),
            );
          }}
        >
          <EditOutlined />
        </IconButton>
      ),
      [t('Deletar')]: (
        <Tooltip
          title={t(
            'Você não pode excluir o grupo porque ele possui etapas vinculadas.',
          )}
          placement={mdDown ? 'bottom' : 'right'}
          leaveTouchDelay={4000}
          disableHoverListener={!hasStages}
        >
          <span
            style={{
              width: '100%',
              minHeight: 40,
              display: 'inline-block',
              pointerEvents: 'auto',
              position: 'relative',
            }}
          >
            <IconButton
              key="delete"
              disabled={!canDelete}
              onClick={() => {
                if (!canDelete) return;
                setNameSelectedGroup(
                  groups.find((group) => group.id === idAction)?.name || '',
                );
                setIsOpenDeleteGroup(true);
              }}
            >
              <DeleteOutlined />
            </IconButton>
          </span>
        </Tooltip>
      ),
    };
  };

  const actionsMappingStages = (row: TableRowType) => {
    return {
      [t('Editar')]: (
        <IconButton
          key="edit"
          onClick={() => {
            const stage = searchStageClicked(row);
            if (stage) handleOpenNewStageModal(stage);
          }}
        >
          <EditOutlined />
        </IconButton>
      ),
      [t('Deletar')]: (
        <IconButton
          key="delete"
          onClick={() => {
            const stage = searchStageClicked(row);
            if (stage) {
              setIdStageToDelete(stage.id);
              setIsOpenDeleteStage(true);
            }
          }}
        >
          <DeleteOutlined />
        </IconButton>
      ),
    };
  };

  useEffect(() => {
    fetchGroupsByModule(selectedModule, setGroups, setIsLoading);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchCommunications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModule]);

  if (mdDown) {
    return (
      <WarningDesktop description="A funcionalidade de grupos e etapas está disponível somente na versão desktop." />
    );
  }

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <Box
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
      >
        <BreadCrumbsHeader
          title={t('Grupos')}
          breadcrumbsLinks={[
            { label: t('Configurações'), href: ROUTES.settings.index },
            { label: t('Grupos e etapas') },
          ]}
        />
        <SaveStatusIndicator isLoadingEdit={isLoading} />
      </Box>
      <Button
        sx={{
          textTransform: 'none',
          minHeight: '32px',
          maxWidth: 'fit-content',
        }}
        ref={anchorRef}
        startIcon={<KeyboardArrowDownOutlined />}
        onClick={handleModuleToggle}
        fullWidth
        variant="outlined"
      >
        {selectedModule}
      </Button>
      <Popper
        sx={{
          width: anchorRef.current ? anchorRef.current.offsetWidth : '200px',
        }}
        open={openModuleOptions}
        anchorEl={anchorRef.current}
        placement="bottom-start"
        role={undefined}
        transition
        disablePortal
      >
        {({ TransitionProps, placement }) => (
          <Grow
            {...TransitionProps}
            style={{
              transformOrigin:
                placement === 'bottom-start' ? 'left top' : 'left bottom',
            }}
          >
            <Paper elevation={4} sx={{ boxShadow: 6 }}>
              <ClickAwayListener onClickAway={handleModuleToggle}>
                <MenuList autoFocusItem>
                  {moduleOptions.map((option) => (
                    <MenuItem
                      key={option.label}
                      selected={option.label === selectedModule}
                      onClick={() => handleModuleSelect(option.label)}
                    >
                      {option.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
      <Box>
        <Button
          startIcon={<Add />}
          color="primary"
          sx={{ width: 'fit-content', float: 'right' }}
          onClick={handleShowNewGroupInput}
        >
          Novo grupo
        </Button>
        <CustomTable
          rows={
            showNewGroupInput
              ? [
                  { id: 'new', name: '', is_active: true, isNew: true },
                  ...(groups ?? []),
                ]
              : (groups ?? [])
          }
          columns={columnsGroups}
          columnMapping={columnMapping}
          actions={actionsMappingGroups}
          renderCell={(row, col) => {
            const isNew =
              typeof row === 'object' && 'isNew' in row && row.isNew;
            const isEditing =
              typeof row === 'object' && 'isEditing' in row && row.isEditing;
            if ((isNew || isEditing) && col === t('Grupo')) {
              return (
                <ClickAwayListener
                  onClickAway={() => {
                    if (isNew) {
                      setShowNewGroupInput(false);
                      setNewGroupName('');
                    }
                    if (isEditing) {
                      setGroups((prev) =>
                        prev.map((g) =>
                          g.isEditing ? { ...g, isEditing: false } : g,
                        ),
                      );
                      setEditingGroupName('');
                    }
                  }}
                >
                  <Box sx={{ width: '100%' }}>
                    <TextField
                      autoFocus
                      value={isEditing ? editingGroupName : newGroupName}
                      onChange={(e) => {
                        if (isEditing) setEditingGroupName(e.target.value);
                        else handleNewGroupNameChange(e as any);
                      }}
                      onKeyDown={handleNewGroupKeyDown}
                      placeholder={t('Digite o nome do grupo')}
                      variant="outlined"
                      size="small"
                      fullWidth
                    />
                  </Box>
                </ClickAwayListener>
              );
            }
            const field = columnMapping[col];
            return field && typeof row === 'object' && field in row
              ? ((row as Record<string, any>)[field] ?? '')
              : '';
          }}
        />
        {!showNewGroupInput && (!groups || groups.length === 0) && (
          <Box mt={2} textAlign="center" color="text.secondary">
            {t('Ainda não existem grupos cadastrados')}
          </Box>
        )}
      </Box>
      <Box mt={6}>
        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          mb={2}
        >
          <Typography variant="h6">{t('Etapas')}</Typography>
          <Button
            startIcon={<Add />}
            color="primary"
            sx={{ width: 'fit-content' }}
            onClick={() => handleOpenNewStageModal(null)}
          >
            {t('Nova etapa')}
          </Button>
        </Box>
        {groups.length > 0 &&
          groups.map((group) => {
            const sortedStages = sortStages(group.stages);
            const hasStages = sortedStages.length > 0;
            return (
              <Accordion key={group.id} disableGutters>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                    width="100%"
                  >
                    <Typography
                      fontWeight={500}
                      sx={{
                        display: 'inline-block',
                        maxWidth: 600,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: 'primary.main',
                      }}
                    >
                      {group.position} - {group.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {hasStages
                        ? t('{{count}} etapa(s)', {
                            count: sortedStages.length,
                          })
                        : t('Sem etapas')}
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  {hasStages ? (
                    <CustomTable
                      rows={sortedStages.map((stage) => ({
                        id: stage.id,
                        position: stage.position,
                        stageName: stage.name,
                        description: stage.description,
                        deadline: stage.deadline_days,
                        progress: `${stage.progress_percent ?? 0}%`,
                        notification: stage.communications,
                        is_last_stage: isLastStage(stage.id),
                      }))}
                      columns={columnsStages.filter(
                        (col) => col !== t('Grupo'),
                      )}
                      columnMapping={columnMapping}
                      actions={actionsMappingStages}
                      onNotificationClick={(row) => {
                        const stage = searchStageClicked(row);
                        if (stage)
                          handleOpenNotificationSettingsModal(row, stage);
                      }}
                    />
                  ) : (
                    <Box textAlign="center" color="text.secondary" py={2}>
                      {t(
                        'Ainda não existem etapas cadastradas para este grupo',
                      )}
                    </Box>
                  )}
                </AccordionDetails>
              </Accordion>
            );
          })}
        {groups.length === 0 &&
          groups.every(
            (group) => !group.stages || group.stages.length === 0,
          ) && (
            <Box mt={2} textAlign="center" color="text.secondary">
              {t('Ainda não existem etapas cadastradas')}
            </Box>
          )}
      </Box>
      <NewStageModal
        open={openNewStageModal}
        onClose={handleCloseNewStageModal}
        groups={groups}
        module={selectedModule === 'Módulo Análises' ? 'analysis' : 'contracts'}
        onStageCreated={handleStageCreated}
        stage={selectedStage}
        onLoading={setIsLoading}
      />
      <NotificationSettingsModal
        open={openNotificationSettingsModal}
        onClose={handleCloseNotificationSettingsModal}
        stageCommunication={selectedStageCommunication}
        communications={communications}
        onUpdateStageCommunications={(stageId, commIds) => {
          setGroups((prev) =>
            prev.map((group) => ({
              ...group,
              stages: (group.stages || []).map((stage) =>
                stage.id === stageId
                  ? { ...stage, communications: commIds }
                  : stage,
              ),
            })),
          );
        }}
        stage={selectedStage}
      />
      <ModalDefault
        isOpen={isOpenDeleteGroup}
        onClose={() => {
          setIsOpenDeleteGroup(false);
        }}
        src={attention}
        primaryButtonProps={{
          onClick: () => {
            const group = groups.find((g) => g.name === nameSelectedGroup);
            if (group) handleDeleteGroup(group.id);
          },
        }}
        secondaryButtonProps={{
          onClick: () => {
            setIsOpenDeleteGroup(false);
          },
        }}
        title={t('Você realmente deseja excluir o grupo {{group_name}}?', {
          group_name:
            nameSelectedGroup.length > 50
              ? nameSelectedGroup.slice(0, 50) + '...'
              : nameSelectedGroup,
        })}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />

      <ModalDefault
        isOpen={isOpenDeleteStage}
        onClose={() => {
          setIsOpenDeleteStage(false);
          setIdStageToDelete(null);
        }}
        src={attention}
        primaryButtonProps={{
          onClick: () => {
            if (idStageToDelete !== null) {
              handleDeleteStage(idStageToDelete);
              setIdStageToDelete(null);
              setIsOpenDeleteStage(false);
            }
          },
        }}
        secondaryButtonProps={{
          onClick: () => {
            setIsOpenDeleteStage(false);
            setIdStageToDelete(null);
          },
        }}
        title={(() => {
          const group = groups.find((group) =>
            (group.stages || []).some(
              (stage) => Number(stage.id) === idStageToDelete,
            ),
          );
          const stage = group?.stages?.find(
            (stage) => Number(stage.id) === idStageToDelete,
          );
          const stageName = stage?.name
            ? stage.name.length > 50
              ? stage.name.slice(0, 50) + '...'
              : stage.name
            : '';
          return t('Você realmente deseja excluir a etapa {{stage_name}}?', {
            stage_name: stageName,
          });
        })()}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </Box>
  );
}
