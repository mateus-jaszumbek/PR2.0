'use client';

import { SyntheticEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { IOSSwitch } from '@/components/IOSSwitch';
import { EvolveFormState } from '@/components/Module/Form/Tabs/Evolution/';
import { useAuth } from '@/contexts/AuthContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';
import { handleErrorAsync } from '@/utils/handlers';
import {
  validateEmailSendingQuotaLimited,
  validateSendingQuotaFullyLimited,
  validateWhatsappSendingQuotaLimited,
} from '@/utils/validates';
import { ExpandMore, InfoOutlined } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Autocomplete,
  AutocompleteProps,
  Box,
  CircularProgress,
  IconButton,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';

interface IEvolveStageProps {
  onChange: (updated: Partial<EvolveFormState>) => void;
  formState: EvolveFormState;
}

const EvolveStage = ({ onChange, formState }: IEvolveStageProps) => {
  const { t } = useTranslation();
  const { moduleType } = useModulesForm();
  const { user } = useAuth();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [openTooltipNotification, setOpenTooltipNotification] = useState(false);

  const groupsSrc = `/api/workflow_groups/?module=${moduleType}`;

  if (user)
    return (
      <>
        <Accordion
          disableGutters
          elevation={0}
          sx={{ '&:before': { display: 'none' } }}
          defaultExpanded
        >
          <AccordionSummary
            expandIcon={<ExpandMore color="primary" />}
            sx={{
              flexDirection: 'row-reverse',
              p: 0,
              '.MuiAccordionSummary-content': {
                justifyContent: 'space-between',
                m: '0',
                alignItems: 'center',
              },
            }}
          >
            <Typography color="primary" variant="subtitle2">
              {t('Evoluir etapa')}
            </Typography>
          </AccordionSummary>

          <AccordionDetails
            sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <Box
              sx={{
                display: 'flex',
                flexDirection: mdDown ? 'column' : 'row',
                alignItems: mdDown ? 'none' : 'flex-end',
                gap: 3,
              }}
            >
              <CustomAutocomplete<WorkflowGroup>
                label={t('Grupo de etapa')}
                src={groupsSrc}
                filterOptions={(opts) => opts.filter((g) => g.is_active)}
                value={
                  formState.group && !formState.group.is_active
                    ? null
                    : formState.group
                }
                getOptionLabel={({ position, name }) => `${position} - ${name}`}
                getOptionKey={(option) => option.id}
                onChange={(_, group) =>
                  onChange({ group: group || null, stage: null, reason: '' })
                }
                sx={{ flex: 1 }}
              />

              <CustomAutocomplete<WorkflowStage>
                label={t('Nova etapa')}
                value={formState.stage}
                disabled={!formState.group}
                options={formState.group?.stages}
                onChange={(_, stage) => onChange({ stage, reason: '' })}
                getOptionLabel={({ position, name }) => `${position} - ${name}`}
                getOptionKey={(option) => option.id}
                sx={{ flex: 1 }}
              />

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  minWidth: 120,
                }}
              >
                <Box display="flex" gap="4px" alignItems="center">
                  <Typography variant="body2" ml="8px">
                    Enviar notificação
                  </Typography>
                  <Tooltip
                    title={
                      validateSendingQuotaFullyLimited(user)
                        ? t(
                            'Seu plano atual não permite o envio de notificações.',
                          )
                        : !validateEmailSendingQuotaLimited(user) &&
                            validateWhatsappSendingQuotaLimited(user)
                          ? t(
                              'Seu plano atual permite o envio de notificações por e-mail, mas não por WhatsApp.',
                            )
                          : !validateWhatsappSendingQuotaLimited(user) &&
                              validateEmailSendingQuotaLimited(user)
                            ? t(
                                'Seu plano atual permite o envio de notificações via WhatsApp, mas não permite por e-mail.',
                              )
                            : t(
                                'Selecione para enviar as notificações de evolução da etapa ao usuário.',
                              )
                    }
                    placement={mdDown ? 'bottom' : 'right'}
                    leaveTouchDelay={6000}
                    open={openTooltipNotification}
                    onOpen={() => setOpenTooltipNotification(true)}
                    onClose={() => setOpenTooltipNotification(false)}
                    slotProps={
                      mdDown
                        ? {
                            popper: {
                              modifiers: [
                                {
                                  name: 'offset',
                                  options: {
                                    offset: [60, -50],
                                  },
                                },
                              ],
                            },
                          }
                        : undefined
                    }
                  >
                    <IconButton
                      size="small"
                      sx={{ padding: '2px' }}
                      onClick={() => {
                        if (mdDown) {
                          setOpenTooltipNotification((prev) => !prev);
                        }
                      }}
                    >
                      <InfoOutlined
                        sx={{ fontSize: '18px', color: '#00A8F3' }}
                      />
                    </IconButton>
                  </Tooltip>
                </Box>
                <IconButton key="active">
                  <IOSSwitch
                    checked={formState.send_communications}
                    disabled={validateSendingQuotaFullyLimited(user)}
                    onChange={(e) =>
                      onChange({ send_communications: e.target.checked })
                    }
                  />
                </IconButton>
              </Box>
            </Box>

            <TextField
              label={t('Motivo (Opcional)')}
              variant="standard"
              disabled={!formState.stage}
              onChange={(e) => onChange({ reason: e.target.value })}
              value={formState.reason}
            />
          </AccordionDetails>
        </Accordion>
      </>
    );
};

type CustomAutocompleteProps<
  Value,
  Multiple extends boolean | undefined,
  DisableClearable extends boolean | undefined,
  FreeSolo extends boolean | undefined,
  ChipComponent extends React.ElementType = 'div',
> = Omit<
  AutocompleteProps<Value, Multiple, DisableClearable, FreeSolo, ChipComponent>,
  'renderInput' | 'options'
> & { label?: string; src?: string; options?: Array<Value> };

function CustomAutocomplete<
  Value,
  Multiple extends boolean | undefined = false,
  DisableClearable extends boolean | undefined = false,
  FreeSolo extends boolean | undefined = false,
  ChipComponent extends React.ElementType = 'div',
>(
  props: CustomAutocompleteProps<
    Value,
    Multiple,
    DisableClearable,
    FreeSolo,
    ChipComponent
  >,
) {
  const {
    label,
    src,
    options: propOptions,
    onOpen,
    ...autocompleteProps
  } = props;

  const { t } = useTranslation();

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  const [isFetching, setIsFetching] = useState(false);
  const [options, setOptions] = useState<Array<Value>>(() => {
    if (propOptions) return [...propOptions];
    return [];
  });

  const handleOpen = async (event: SyntheticEvent) => {
    if (isFetching || options.length > 0 || !src) return;

    setIsFetching(true);
    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<Array<Value>>(src);
      return data;
    }).finally(() => setIsFetching(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setOptions(response);
    onOpen?.(event);
  };

  useEffect(() => {
    setOptions(() => {
      if (propOptions) return [...propOptions];
      return [];
    });
  }, [propOptions]);

  return (
    <Autocomplete
      {...autocompleteProps}
      onOpen={handleOpen}
      loading={isFetching}
      loadingText={<CustomLoading />}
      options={isFetching ? [] : options}
      noOptionsText={t('Nenhum resultado encontrado')}
      renderInput={(p) => <TextField {...p} label={label} variant="standard" />}
      renderOption={(liProps, option) => {
        const getLabel = autocompleteProps.getOptionLabel;
        const labelText = getLabel ? getLabel(option as Value) : '';
        const key = autocompleteProps.getOptionKey?.(option) ?? liProps.key;

        return (
          <li {...liProps} key={key}>
            <Typography noWrap title={labelText} sx={{ maxWidth: '100%' }}>
              {labelText}
            </Typography>
          </li>
        );
      }}
      slotProps={{ popper: { sx: { ...paperShadow } } }}
    />
  );
}

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center" my={1}>
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default EvolveStage;
