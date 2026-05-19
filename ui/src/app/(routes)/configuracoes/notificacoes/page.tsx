'use client';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CustomTable, {
  TableRowType,
} from '@/components/Communications/CustomTable';
import RecipientChips from '@/components/Communications/RecipientChips';
import TemplateIcons from '@/components/Communications/TemplateIcons';
import { IOSSwitch } from '@/components/IOSSwitch';
import NewCommunicationModal from '@/components/Modals/Communication/NewCommunication';
import ModalDefault from '@/components/Modals/ModalDefault';
import { useLoading } from '@/contexts/LoadingContext';
import attention from '@/images/attention.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { ICommunication } from '@/types/api/communications';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Add, DeleteOutlined, EditOutlined } from '@mui/icons-material';
import { Box, Button, IconButton, Typography } from '@mui/material';
import { useMediaQuery } from '@mui/system';

export default function CommunicationsPage() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const mdUp = useMediaQuery(theme.breakpoints.up('md'));

  const [openCommunicationModal, setOpenCommunicationModal] = useState(false);
  const [isOpenDeleteCommunication, setIsOpenDeleteCommunication] =
    useState(false);
  const [communications, setCommunications] = useState<ICommunication[]>([]);
  const [communicationSelected, setCommunicationSelected] =
    useState<ICommunication | null>(null);

  const columnsCommunications = [
    t('Módulo'),
    t('Nome'),
    t('Descrição'),
    t('Destinatário'),
    t('Status'),
    t('Template'),
    t('Editar'),
    t('Deletar'),
  ];

  const columnMapping = {
    [t('Módulo')]: 'module',
    [t('Nome')]: 'name',
    [t('Descrição')]: 'description',
  };

  const handleOpenNewCommunicationModal = () => {
    setCommunicationSelected(null);
    setOpenCommunicationModal(true);
  };

  const handleOpenEditCommunicationModal = (communication: ICommunication) => {
    setCommunicationSelected(communication);
    setOpenCommunicationModal(true);
  };

  const handleCloseNewCommunicationModal = () => {
    setOpenCommunicationModal(false);
    setCommunicationSelected(null);
  };

  const handleCommunicationCreated = (newCommunication: ICommunication) => {
    setCommunications((prev) => [...prev, newCommunication]);
  };

  const handleCommunicationUpdated = (updated: ICommunication) => {
    setCommunications((prev) =>
      prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)),
    );
  };

  const handleToggleActive = async (id: number) => {
    const communication = communications.find(
      (communication) => communication.id === id,
    );
    if (!communication) return;
    const updated = { ...communication, is_active: !communication.is_active };
    setIsLoading(true);
    const [_, error] = await handleErrorAsync(async () => {
      await api.put(`/api/communications/${id}/`, updated);
      setCommunications((prev) =>
        prev.map((communication) =>
          communication.id === id
            ? { ...communication, is_active: updated.is_active }
            : communication,
        ),
      );
    });
    if (error) {
      Toast('error', error?.message || t('Erro ao atualizar notificação'));
    }
    setIsLoading(false);
  };

  const handleDeleteCommunication = async (id: number) => {
    const communication = communications.find((c) => c.id === id);
    if (!communication) return;
    setIsLoading(true);
    const [_, error] = await handleErrorAsync(async () => {
      await api.delete(`/api/communications/${id}/`);
      setCommunications((prev) => prev.filter((c) => c.id !== id));
    });
    if (error) {
      Toast('error', error.message || t('Erro ao excluir notificação'));
    } else {
      Toast('success', t('Notificação excluída com sucesso'));
    }
    setIsLoading(false);
    setCommunicationSelected(null);
  };

  const actionsMappingCommunications = (row: TableRowType) => {
    const idAction = row.id;

    return {
      [t('Destinatário')]: (
        <RecipientChips
          send_to_client={row.send_to_client}
          send_to_responsible={row.send_to_responsible}
          send_to_partner={row.send_to_partner}
        />
      ),
      [t('Status')]: (
        <IconButton key="active" onClick={() => handleToggleActive(idAction)}>
          <IOSSwitch
            checked={
              communications.find(
                (communication) => communication.id === idAction,
              )?.is_active ?? false
            }
          />
        </IconButton>
      ),
      [t('Template')]: (
        <TemplateIcons
          is_whatsapp_active={row.is_whatsapp_active}
          is_email_active={row.is_email_active}
        />
      ),
      [t('Editar')]: (
        <IconButton
          key={`edit-${idAction}`}
          onClick={() =>
            handleOpenEditCommunicationModal(row as ICommunication)
          }
        >
          <EditOutlined />
        </IconButton>
      ),
      [t('Deletar')]: (
        <IconButton
          key={`delete-${idAction}`}
          onClick={() => {
            setCommunicationSelected(row as ICommunication);
            setIsOpenDeleteCommunication(true);
          }}
        >
          <DeleteOutlined />
        </IconButton>
      ),
    };
  };

  const fetchCommunications = async () => {
    setIsLoading(true);
    const [data, error] = await handleErrorAsync(async () => {
      const response = await api.get(`api/communications/`);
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

  useEffect(() => {
    fetchCommunications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box
      width="100%"
      height="100%"
      display="flex"
      flexDirection="column"
      gap={3}
    >
      <Box
        display="flex"
        flexDirection={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems="center"
        gap={{ xs: 2, md: 1 }}
      >
        <Box width={{ xs: '100%', md: 'auto' }}>
          <BreadCrumbsHeader
            title={t('Notificações')}
            breadcrumbsLinks={[
              { label: t('Configurações'), href: ROUTES.settings.index },
              { label: t('Notificações') },
            ]}
          />
        </Box>
      </Box>

      <Box
        display={mdUp ? 'block' : 'flex'}
        flexDirection={{ xs: 'column', md: 'row' }}
        gap={2}
      >
        <Button
          startIcon={<Add />}
          color="primary"
          variant="contained"
          sx={{
            width: { xs: '100%', md: 'fit-content' },
            float: 'right',
            mb: mdUp ? 2 : 0,
          }}
          onClick={handleOpenNewCommunicationModal}
        >
          Nova notificação
        </Button>
        {communications.length === 0 ? (
          <Box mt={12} textAlign="center" color="text.secondary">
            {t('Ainda não existem notificações cadastradas')}
          </Box>
        ) : mdUp ? (
          <CustomTable
            rows={communications as TableRowType[]}
            columns={columnsCommunications}
            columnMapping={columnMapping}
            actions={actionsMappingCommunications}
          />
        ) : (
          communications.map((communication) => {
            const moduleTranslationMap: Record<string, string> = {
              analysis: t('Análises'),
              contracts: t('Contratos'),
              customers: t('Clientes'),
            };
            return (
              <Box
                key={communication.id}
                sx={{
                  cursor: 'pointer',
                  border: '1px solid #E0E0E0',
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <Box
                  display="flex"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Button
                    variant="outlined"
                    sx={{
                      color: 'primary.main',
                      borderColor: 'primary.main',
                      pointerEvents: 'none',
                      minHeight: '22px',
                      p: '2px 10px',
                    }}
                  >
                    {moduleTranslationMap[communication.module] ||
                      communication.module}
                  </Button>
                  <Box display="flex" gap={1}>
                    <IconButton
                      key="active"
                      onClick={() => handleToggleActive(communication.id)}
                    >
                      <IOSSwitch checked={communication.is_active} />
                    </IconButton>
                    <IconButton
                      key="edit"
                      onClick={() => {
                        setCommunicationSelected(communication);
                        setOpenCommunicationModal(true);
                      }}
                    >
                      <EditOutlined />
                    </IconButton>
                    <IconButton
                      key="delete"
                      onClick={() => {
                        setCommunicationSelected(communication);
                        setIsOpenDeleteCommunication(true);
                      }}
                    >
                      <DeleteOutlined />
                    </IconButton>
                  </Box>
                </Box>
                <Typography variant="body2">{communication.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {communication.description}
                </Typography>
                <TemplateIcons
                  is_whatsapp_active={communication.is_whatsapp_active}
                  is_email_active={communication.is_email_active}
                />
                <RecipientChips
                  send_to_client={communication.send_to_client}
                  send_to_responsible={communication.send_to_responsible}
                  send_to_partner={communication.send_to_partner}
                />
              </Box>
            );
          })
        )}
      </Box>
      <NewCommunicationModal
        open={openCommunicationModal}
        onClose={handleCloseNewCommunicationModal}
        communicationSelected={communicationSelected}
        onCommunicationCreated={handleCommunicationCreated}
        onCommunicationUpdated={handleCommunicationUpdated}
        onLoading={setIsLoading}
      />
      <ModalDefault
        isOpen={isOpenDeleteCommunication}
        onClose={() => {
          setIsOpenDeleteCommunication(false);
        }}
        src={attention}
        primaryButtonProps={{
          onClick: () => {
            if (communicationSelected?.id) {
              handleDeleteCommunication(communicationSelected.id);
              setIsOpenDeleteCommunication(false);
            }
          },
        }}
        secondaryButtonProps={{
          onClick: () => {
            setIsOpenDeleteCommunication(false);
          },
          variant: 'contained',
        }}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
        title={
          t('Você realmente deseja excluir a notificação') +
          ` "${communicationSelected?.name}"?`
        }
      />
    </Box>
  );
}
