'use client';
import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICommunication } from '@/types/api/communications';
import { WorkflowStage } from '@/types/api/workflowGroups';
import { handleErrorAsync } from '@/utils/handlers';
import { Close, ExpandMore } from '@mui/icons-material';
import {
  Box,
  Typography,
  Button,
  Modal,
  IconButton,
  Autocomplete,
  ChipProps,
  Chip,
  TextField,
} from '@mui/material';

type StageCommunicationItem = number | ICommunication;
type StageCommunications = StageCommunicationItem[];

type WorkflowStageWithFlexibleCommunications = Omit<
  WorkflowStage,
  'communications'
> & {
  communications: StageCommunications;
};

interface NotificationSettingsModal {
  open: boolean;
  onClose: () => void;
  stageCommunication: WorkflowStageWithFlexibleCommunications;
  communications: ICommunication[];
  onUpdateStageCommunications: (
    stageId: number,
    communications: number[],
  ) => void;
  stage?: WorkflowStageWithFlexibleCommunications | null;
}

export default function NotificationSettingsModal({
  open,
  onClose,
  stageCommunication,
  communications,
  onUpdateStageCommunications,
  stage,
}: NotificationSettingsModal) {
  const { t } = useTranslation();
  const { isLoading, setIsLoading } = useLoading();

  const [selectedCommunications, setSelectedCommunications] = useState<
    ICommunication[]
  >([]);

  const [initialCommunications, setInitialCommunications] = useState<
    ICommunication[]
  >([]);

  const isUnchanged = useMemo(() => {
    if (initialCommunications.length !== selectedCommunications.length) {
      return false;
    }
    const selectedIds = new Set(selectedCommunications.map((c) => c.id));
    return initialCommunications.every((ic) => selectedIds.has(ic.id));
  }, [initialCommunications, selectedCommunications]);

  const handleCreateCommunication = async (id: number) => {
    setIsLoading(true);
    const currentSelection = [...selectedCommunications];
    const payload = { communications: currentSelection.map((c) => c.id) };
    const [_, error] = await handleErrorAsync(async () => {
      await api.patch(`/api/workflow_stages/${id}/`, payload);
    });
    if (error) {
      Toast('error', error?.message);
      setIsLoading(false);
      return;
    }

    onUpdateStageCommunications(
      id,
      currentSelection.map((c) => c.id),
    );

    setSelectedCommunications(currentSelection);

    Toast(
      'success',
      stage?.communications && stage.communications.length
        ? t('Notificação alterada com sucesso!')
        : t('Notificação criada com sucesso!'),
    );
    setIsLoading(false);
    onClose();
  };

  useEffect(() => {
    if (!stage) return;

    const stageCommunicationItems: StageCommunications =
      stage.communications || [];
    const communicationIds: number[] = stageCommunicationItems.map((item) =>
      typeof item === 'object' ? item.id : item,
    );

    if (communicationIds.length > 0) {
      const mapped = communications.filter((c) =>
        communicationIds.includes(c.id),
      );
      setSelectedCommunications(mapped);
      setInitialCommunications(mapped);
    } else {
      setSelectedCommunications([]);
    }
  }, [communications, stage, open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Box
        sx={{
          width: 484,
          height: 344,
          borderRadius: 3,
          bgcolor: 'background.paper',
          boxShadow: 24,
          p: 3,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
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
            Configurações de notificações
          </Typography>
          <IconButton sx={{ p: 0 }} color="inherit" onClick={onClose}>
            <Close />
          </IconButton>
        </Box>
        <Box
          sx={{
            mt: 2,
            display: 'flex',
            gap: 1,
            alignItems: 'center',
          }}
        >
          <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
            Nome da etapa:
          </Typography>
          <Typography
            variant="body2"
            sx={{
              width: '70%',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={stageCommunication.name}
          >
            {stageCommunication.name}
          </Typography>
        </Box>
        <Box
          component="form"
          onSubmit={async (e) => {
            e.preventDefault();
            await handleCreateCommunication(stageCommunication.id);
          }}
          sx={{ height: '100%', mt: 6 }}
        >
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
            }}
          >
            <Box>
              <Autocomplete
                multiple
                value={selectedCommunications}
                options={communications}
                isOptionEqualToValue={(opt, value) => opt.id === value.id}
                getOptionLabel={(option) => option.name}
                popupIcon={<ExpandMore />}
                slotProps={{
                  popper: {
                    sx: {
                      boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
                    },
                  },
                }}
                onChange={(_, value) => setSelectedCommunications(value)}
                noOptionsText={t('Nenhuma opção disponível')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('Notificações')}
                    slotProps={{ inputLabel: { shrink: true } }}
                    variant="standard"
                  />
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <CustomChip
                      {...getTagProps({ index })}
                      key={option.id}
                      label={option.name}
                    />
                  ))
                }
              />
              <Typography
                variant="caption"
                sx={{ display: 'block', color: 'text.secondary' }}
              >
                {t(
                  'Selecione uma ou mais notificações que deseja enviar automaticamente',
                )}
              </Typography>
            </Box>
            <Button
              variant="contained"
              color="primary"
              type="submit"
              fullWidth
              disabled={
                isLoading ||
                (selectedCommunications.length === 0 && isUnchanged) ||
                isUnchanged
              }
            >
              {isLoading ? t('Salvando...') : t('Salvar')}
            </Button>
          </Box>
        </Box>
      </Box>
    </Modal>
  );
}

function CustomChip(props: ChipProps) {
  return (
    <Chip
      {...props}
      variant="outlined"
      sx={(theme) => ({
        backgroundColor: 'primary.main',
        color: 'white',
        '& .MuiChip-deleteIcon': { color: 'white' },
        '& .MuiChip-deleteIcon:hover': { color: 'white !important' },
        '&:hover': {
          backgroundColor: `${theme.palette.primary.main} !important`,
        },
      })}
    />
  );
}
