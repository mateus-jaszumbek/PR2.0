'use client';
import { useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { IOSSwitch } from '@/components/IOSSwitch';
import CustomCheckbox from '@/components/ReactHookForm/CustomCheckbox';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { ICommunication } from '@/types/api/communications';
import { handleErrorAsync } from '@/utils/handlers';
import {
  validateEmailSendingQuotaLimited,
  validateWhatsappSendingQuotaLimited,
} from '@/utils/validates';
import { communicationSchema } from '@/validators/communications';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close, ExpandMore, InfoOutlined } from '@mui/icons-material';
import {
  Box,
  Typography,
  Button,
  Modal,
  IconButton,
  MenuItem,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  useMediaQuery,
  Tooltip,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface NewCommunicationModalProps {
  open: boolean;
  onClose: () => void;
  communicationSelected: ICommunication | null;
  onCommunicationCreated?: (newCommunication: ICommunication) => void;
  onCommunicationUpdated?: (updated: ICommunication) => void;
  onLoading: (loading: boolean) => void;
}

export default function NewCommunicationModal(
  props: NewCommunicationModalProps,
) {
  const { t } = useTranslation();
  const mdUp = useMediaQuery(theme.breakpoints.up('md'));
  const { user } = useAuth();
  const {
    open,
    onClose,
    communicationSelected,
    onCommunicationCreated,
    onCommunicationUpdated,
    onLoading,
  } = props;

  const [openTooltips, setOpenTooltips] = useState<{ [key: string]: boolean }>(
    {},
  );

  const handleOpenTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: true }));
  };

  const handleCloseTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: false }));
  };

  const moduleOptions = [
    {
      label: 'Módulo Clientes',
      module: 'customers',
    },
    {
      label: 'Módulo Contratos',
      module: 'contracts',
    },
    {
      label: 'Módulo Análises',
      module: 'analysis',
    },
  ];

  const handleSubmitForm = async (values: FieldValues) => {
    onLoading(true);
    const isEdit = !!communicationSelected?.id;

    const [data, error] = await handleErrorAsync(async () => {
      if (isEdit) {
        const response = await api.put(
          `/api/communications/${communicationSelected?.id}/`,
          values,
        );
        return response.data;
      }
      const response = await api.post('/api/communications/', {
        ...values,
        is_active: true,
      });
      return response.data;
    });

    if (error) {
      Toast('error', error.message);
      onLoading(false);
      return;
    }

    Toast(
      'success',
      isEdit
        ? t('Notificação atualizada com sucesso!')
        : t('Notificação criada com sucesso!'),
    );

    if (isEdit) {
      onCommunicationUpdated?.(data);
    } else {
      onCommunicationCreated?.(data);
    }

    onLoading(false);
    onClose();
  };

  if (user)
    return (
      <Modal
        open={open}
        onClose={onClose}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        <Box
          sx={{
            width: 950,
            height: mdUp ? '80%' : '100%',
            borderRadius: mdUp ? 3 : 0,
            bgcolor: 'background.paper',
            boxShadow: 24,
            p: 3,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            minHeight: 0,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              position: 'sticky',
              top: 0,
              zIndex: 2,
              bgcolor: 'background.paper',
              pb: 1,
            }}
          >
            <Typography sx={{ fontSize: '20px', fontWeight: 'medium' }}>
              {communicationSelected
                ? 'Editar notificação'
                : 'Nova notificação'}
            </Typography>
            <IconButton sx={{ p: 0 }} color="inherit" onClick={onClose}>
              <Close />
            </IconButton>
          </Box>
          <CustomForm
            onSubmit={handleSubmitForm}
            resolver={zodResolver(communicationSchema)}
            defaultValues={{
              name: communicationSelected?.name || '',
              description: communicationSelected?.description || '',
              send_to_client: communicationSelected?.send_to_client || false,
              send_to_responsible:
                communicationSelected?.send_to_responsible || false,
              send_to_partner: communicationSelected?.send_to_partner || false,
              module: communicationSelected?.module || '',
              is_whatsapp_active:
                (communicationSelected?.is_whatsapp_active &&
                  !validateWhatsappSendingQuotaLimited(user)) ||
                false,
              whatsapp_body: communicationSelected?.whatsapp_body || '',
              is_email_active:
                (communicationSelected?.is_email_active &&
                  !validateEmailSendingQuotaLimited(user)) ||
                false,
              email_body: communicationSelected?.email_body || '',
            }}
            display="flex"
            flexDirection="column"
            flex={1}
            gap={2}
            sx={{ minHeight: 0, display: 'flex', flexDirection: 'column' }}
          >
            {({ formState, watch, setValue }) => {
              return (
                <>
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                      mt: 2,
                      flex: 1,
                      overflowY: 'auto',
                      pr: 1,
                      pb: 10,
                      minHeight: 0,
                    }}
                  >
                    <Grid container spacing={6}>
                      <Grid size={mdUp ? 6 : 12}>
                        <CustomTextField
                          name="name"
                          label="Nome da notificação"
                          fullWidth
                          variant="standard"
                        />
                      </Grid>
                      <Grid size={mdUp ? 6 : 12}>
                        <CustomSelect
                          name="module"
                          label="Selecione o módulo"
                          fullWidth
                          variant="standard"
                        >
                          {moduleOptions.map((moduleOption) => (
                            <MenuItem
                              key={moduleOption.module}
                              value={moduleOption.module}
                            >
                              {moduleOption.label}
                            </MenuItem>
                          ))}
                        </CustomSelect>
                      </Grid>
                      <Grid size={12}>
                        <CustomTextField
                          name="description"
                          label="Escreva uma descrição"
                          fullWidth
                          variant="standard"
                        />
                      </Grid>
                    </Grid>
                    <Box>
                      <Typography>Destinatários</Typography>
                      <Box
                        display="flex"
                        flexDirection={mdUp ? 'row' : 'column'}
                        gap={mdUp ? 2 : 0}
                      >
                        <CustomCheckbox
                          name="send_to_client"
                          label={t('Cliente')}
                        />
                        <CustomCheckbox
                          name="send_to_responsible"
                          label={t('Responsável')}
                        />
                        <CustomCheckbox
                          name="send_to_partner"
                          label={t('Parceiro')}
                        />
                      </Box>
                      {formState.errors.send_to_client && (
                        <Typography
                          variant="caption"
                          color="error"
                          sx={{ mt: 0.5, display: 'block' }}
                        >
                          {formState.errors.send_to_client.message as string}
                        </Typography>
                      )}
                    </Box>
                    <Accordion
                      defaultExpanded
                      disableGutters
                      elevation={0}
                      sx={{ '&:before': { display: 'none' } }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMore color="primary" />}
                        sx={{
                          flexDirection: 'row-reverse',
                          p: 0,
                          '.MuiAccordionSummary-content': {
                            m: '0',
                            alignItems: 'center',
                          },
                          gap: 1,
                        }}
                      >
                        <Typography
                          component="span"
                          color="primary"
                          variant="subtitle2"
                        >
                          WhatsApp
                        </Typography>
                        <IOSSwitch
                          sx={{ ml: 2 }}
                          name="is_whatsapp_active"
                          checked={watch('is_whatsapp_active') || false}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) => {
                            const { checked } = event.target;
                            setValue('is_whatsapp_active', checked);
                          }}
                          disabled={validateWhatsappSendingQuotaLimited(user)}
                        />
                        {validateWhatsappSendingQuotaLimited(user) && (
                          <Tooltip
                            title={t(
                              'Seu plano atual não permite o envio de notificações por WhatsApp.',
                            )}
                            leaveTouchDelay={4000}
                            open={!!openTooltips['whatsapp']}
                            onOpen={() => handleOpenTooltip('whatsapp')}
                            onClose={() => handleCloseTooltip('whatsapp')}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: 2,
                                marginLeft: 8,
                                cursor: 'pointer',
                              }}
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenTooltip('whatsapp');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.stopPropagation();
                                  handleOpenTooltip('whatsapp');
                                }
                              }}
                              aria-label={t(
                                'Seu plano atual não permite o envio de notificações por WhatsApp.',
                              )}
                              role="button"
                            >
                              <InfoOutlined
                                sx={{ fontSize: '18px', color: '#00A8F3' }}
                              />
                            </span>
                          </Tooltip>
                        )}
                      </AccordionSummary>
                      <AccordionDetails sx={{ p: 0 }}>
                        <CustomTextField
                          name="whatsapp_body"
                          fullWidth
                          variant="outlined"
                          multiline
                          rows={6}
                          sx={{
                            '& .MuiInputBase-inputMultiline': {
                              overflow: 'auto',
                            },
                          }}
                          disabled={validateWhatsappSendingQuotaLimited(user)}
                        />
                      </AccordionDetails>
                    </Accordion>
                    <Accordion
                      defaultExpanded
                      disableGutters
                      elevation={0}
                      sx={{ '&:before': { display: 'none' } }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMore color="primary" />}
                        sx={{
                          flexDirection: 'row-reverse',
                          p: 0,
                          '.MuiAccordionSummary-content': {
                            m: '0',
                            alignItems: 'center',
                          },
                          gap: 1,
                        }}
                      >
                        <Typography
                          component="span"
                          color="primary"
                          variant="subtitle2"
                        >
                          E-mail
                        </Typography>
                        <IOSSwitch
                          sx={{ ml: 2 }}
                          name="is_email_active"
                          checked={watch('is_email_active') || false}
                          onClick={(event) => event.stopPropagation()}
                          onChange={(event) => {
                            const { checked } = event.target;
                            setValue('is_email_active', checked);
                          }}
                          disabled={validateEmailSendingQuotaLimited(user)}
                        />
                        {validateEmailSendingQuotaLimited(user) && (
                          <Tooltip
                            title={t(
                              'Seu plano atual não permite o envio de notificações por e-mail.',
                            )}
                            leaveTouchDelay={4000}
                            open={!!openTooltips['email']}
                            onOpen={() => handleOpenTooltip('email')}
                            onClose={() => handleCloseTooltip('email')}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                padding: 2,
                                marginLeft: 8,
                                cursor: 'pointer',
                              }}
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenTooltip('email');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.stopPropagation();
                                  handleOpenTooltip('email');
                                }
                              }}
                              aria-label={t(
                                'Seu plano atual não permite o envio de notificações por e-mail.',
                              )}
                              role="button"
                            >
                              <InfoOutlined
                                sx={{ fontSize: '18px', color: '#00A8F3' }}
                              />
                            </span>
                          </Tooltip>
                        )}
                      </AccordionSummary>
                      <AccordionDetails sx={{ p: 0 }}>
                        <CustomTextField
                          name="email_body"
                          fullWidth
                          variant="outlined"
                          multiline
                          rows={6}
                          sx={{
                            '& .MuiInputBase-inputMultiline': {
                              overflow: 'auto',
                            },
                          }}
                          disabled={validateEmailSendingQuotaLimited(user)}
                        />
                      </AccordionDetails>
                    </Accordion>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        mt: 3,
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
