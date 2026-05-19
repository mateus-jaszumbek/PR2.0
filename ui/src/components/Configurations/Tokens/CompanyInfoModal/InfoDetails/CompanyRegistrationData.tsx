'use client';

import { PropsWithChildren, useRef, useState } from 'react';
import { Controller, FieldValues, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { z } from 'zod';

import { CustomSkeleton } from '@/components/Configurations/Tokens/CompanyInfoModal/InfoDetails';
import CompanyPlanInfo from '@/components/Configurations/Tokens/CompanyInfoModal/PlanInfo';
import { IOSSwitch } from '@/components/IOSSwitch';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomTextField, {
  CustomTextFieldProps,
} from '@/components/ReactHookForm/CustomTextField';
import {
  useRegisteredCompanyDetails,
  useRegisteredCompanyPlanSubscription,
  useRegisteredCompanyPlanSubscriptionLogs,
} from '@/contexts/RegisteredCompanyDetails';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IPlanSubscription } from '@/types/api/plans';
import { dateZeroHour } from '@/utils';
import {
  inputCepMask,
  inputCnpjMask,
  inputCpfMask,
  withCustomBRCellPhoneOnlyCountry,
  withCustomBRResidentialPhoneOnlyCountry,
} from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close, Today } from '@mui/icons-material';
import {
  Box,
  BoxProps,
  Button,
  FormControlLabel,
  IconButton,
  Modal,
  Typography,
  useMediaQuery,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker } from '@mui/x-date-pickers';

type SectionDetailsProps = PropsWithChildren<{ title?: string }> & BoxProps;

interface ICompanyRegistrationDataProps {
  companyId: number;
}

const CompanyRegistrationData = (props: ICompanyRegistrationDataProps) => {
  const { companyId } = props;
  const { t } = useTranslation();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const { company, loading } = useRegisteredCompanyDetails(companyId);
  const { planSubscription, setPlanSubscription } =
    useRegisteredCompanyPlanSubscription(companyId, mdUp);
  const { loadInitialLogs } =
    useRegisteredCompanyPlanSubscriptionLogs(companyId);

  const [openPlanModal, setOpenPlanModal] = useState(false);
  const suspendInputRef = useRef<HTMLInputElement>(null);

  const mdDown = useMediaQuery((theme) => theme.breakpoints.down('md'));

  const handleSuspendPlan = async (values: FieldValues) => {
    const payload = {
      suspend_at: values.suspend_at,
      observations: values.suspend_observations,
    };

    const [planSubscriptionUpdated, error] = await handleErrorAsync(
      async () => {
        const url = `/api/plan_subscriptions/${planSubscription?.id}/schedule_suspension/`;
        const { data } = await api.post<IPlanSubscription>(url, payload);
        return data;
      },
    );

    if (error) {
      Toast('error', error.message);
      return;
    }

    await loadInitialLogs(companyId);
    setPlanSubscription(planSubscriptionUpdated);
    Toast('success', t('A suspensão do plano foi agendada com sucesso!'));
  };

  const scrollInput = () => {
    const options = { behavior: 'smooth' as const, block: 'start' as const };
    setTimeout(() => {
      suspendInputRef.current?.scrollIntoView(options);
    }, 0);
  };

  const hasSuspension =
    Boolean(planSubscription?.suspension_scheduled_to) &&
    Boolean(planSubscription?.suspension_observations) &&
    !planSubscription?.suspension_cancelled_at;

  const defaultValues = {
    ...company,
    cnpj: company?.cnpj || '',
    cpf: company?.cpf || '',
    phone: company?.phone || '',
    alternative_phone: company?.alternative_phone || '',
    suspend_plan: hasSuspension,
    suspend_at: planSubscription?.suspension_scheduled_to
      ? new Date(planSubscription.suspension_scheduled_to)
      : '',
    suspend_observations: planSubscription?.suspension_observations || '',
  };

  const validateDate = (date: Date) => {
    const currentDate = dateZeroHour();
    return dateZeroHour(date).getTime() >= currentDate.getTime();
  };

  const suspendSchema = z.object({
    suspend_at: z
      .date({ errorMap: () => ({ message: t('A data informada é inválida') }) })
      .refine(validateDate, {
        message: t('A suspensão deve ser uma data futura'),
      })
      .transform((value) => value.toISOString()),
    suspend_observations: z
      .string()
      .nonempty(t('Este campo é obrigatório'))
      .refine(
        (observation) => !!observation.trim(),
        t('Este campo é obrigatório'),
      ),
  });

  return (
    <>
      {loading && <CustomSkeleton />}

      {!loading && !company && (
        <Typography variant="body2" color="text.secondary" align="center">
          {t('Não foi possível carregar os dados da empresa')}
        </Typography>
      )}

      {!loading && company && (
        <>
          <CustomForm
            onSubmit={handleSuspendPlan}
            defaultValues={defaultValues}
            values={defaultValues}
            resolver={zodResolver(suspendSchema)}
          >
            {({ control, watch }) => (
              <Box
                sx={[
                  {
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                    pb: { xs: 8, md: 1 },
                  },
                  watch('suspend_plan') && { pb: { xs: 24, sm: 18, md: 2 } },
                ]}
              >
                <Grid container columns={12} columnSpacing={2} rowSpacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    {!!company?.cnpj ? (
                      <CustomFormInputMask
                        label={t('CNPJ')}
                        name="cnpj"
                        mask={inputCnpjMask}
                        disabled
                        fullWidth
                      />
                    ) : (
                      <CustomFormInputMask
                        label={t('CPF')}
                        name="cpf"
                        mask={inputCpfMask}
                        disabled
                        fullWidth
                      />
                    )}
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }} />

                  <Grid size={{ xs: 12, md: 6 }}>
                    <DisabledTextField
                      name="full_name"
                      label={t('Razão social')}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <DisabledTextField
                      name="display_name"
                      label={t('Nome fantasia')}
                    />
                  </Grid>
                </Grid>

                <SectionDetails title={t('Contato')}>
                  <Grid container columns={12} columnSpacing={2} rowSpacing={3}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <DisabledTextField name="email" label={t('E-mail')} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <DisabledTextField name="website_url" label={t('Site')} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <CustomFormPhoneInput
                        label={t('Telefone')}
                        name="alternative_phone"
                        countries={withCustomBRResidentialPhoneOnlyCountry}
                        disabled
                        fullWidth
                      />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <CustomFormPhoneInput
                        label={t('Celular')}
                        name="phone"
                        countries={withCustomBRCellPhoneOnlyCountry}
                        disabled
                        fullWidth
                      />
                    </Grid>
                  </Grid>
                </SectionDetails>

                <SectionDetails title={t('Endereço')}>
                  <Grid container columns={12} columnSpacing={2} rowSpacing={3}>
                    <Grid size={{ xs: 12, md: 6 }}>
                      <CustomFormInputMask
                        label={t('CEP')}
                        name="zipcode"
                        mask={inputCepMask}
                        disabled
                        fullWidth
                      />
                    </Grid>

                    <Grid size={12}>
                      <DisabledTextField
                        name="street"
                        label={t('Logradouro')}
                        multiline
                      />
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                      <DisabledTextField name="number" label={t('Número')} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                      <DisabledTextField
                        name="neighbourhood"
                        label={t('Bairro')}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, md: 4 }}>
                      <DisabledTextField
                        name="complement"
                        label={t('Complemento')}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <DisabledTextField name="state" label={t('Estado')} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                      <DisabledTextField name="city" label={t('Cidade')} />
                    </Grid>
                  </Grid>
                </SectionDetails>

                {planSubscription && (
                  <>
                    <Controller
                      control={control}
                      name="suspend_plan"
                      render={({ field }) => (
                        <FormControlLabel
                          {...field}
                          ref={suspendInputRef}
                          onChange={(e, checked) => {
                            if (checked) scrollInput();
                            field.onChange(e);
                          }}
                          checked={field.value}
                          label={t('Suspensão de plano')}
                          sx={{ gap: 2, ml: 0 }}
                          slotProps={{
                            typography: {
                              variant: 'body2',
                              color: 'textPrimary',
                            },
                          }}
                          control={<IOSSwitch />}
                        />
                      )}
                    />

                    {watch('suspend_plan') && (
                      <SectionDetails
                        sx={{ pb: { md: 10 }, position: 'relative' }}
                      >
                        <Grid
                          container
                          columns={12}
                          columnSpacing={2}
                          rowSpacing={3}
                        >
                          <Grid size={{ xs: 12, md: 6 }}>
                            <Controller
                              control={control}
                              name="suspend_at"
                              render={({ field, fieldState }) => (
                                <DatePicker
                                  {...field}
                                  value={field.value && new Date(field.value)}
                                  slots={{
                                    openPickerIcon: () => (
                                      <Today fontSize="small" />
                                    ),
                                  }}
                                  slotProps={{
                                    desktopPaper: {
                                      sx: {
                                        boxShadow:
                                          '0px 0px 10px rgba(0, 0, 0, 0.2)',
                                      },
                                    },
                                    textField: {
                                      fullWidth: true,
                                      variant: 'standard',
                                      error: !!fieldState.error,
                                      helperText: fieldState.error?.message,
                                    },
                                    openPickerButton: { size: 'small' },
                                  }}
                                  disablePast
                                />
                              )}
                            />
                          </Grid>

                          <Grid size={12}>
                            <CustomTextField
                              label={t('Motivo')}
                              name="suspend_observations"
                              multiline
                              fullWidth
                            />
                          </Grid>
                        </Grid>

                        <SuspendPlanButtons />
                      </SectionDetails>
                    )}
                  </>
                )}

                {mdDown && (
                  <Button
                    variant="outlined"
                    onClick={() => setOpenPlanModal(true)}
                    sx={[
                      {
                        px: 5,
                        position: 'fixed',
                        bottom: 24,
                        right: 32,
                        width: 'fit-content',
                        textTransform: 'none',
                        boxShadow: '0px 0px 10px 0px #00000080',
                        backgroundColor: 'background.paper',
                      },
                      watch('suspend_plan') && { bottom: { xs: 150, sm: 100 } },
                    ]}
                  >
                    {t('Meu plano')}
                  </Button>
                )}
              </Box>
            )}
          </CustomForm>

          {mdDown && (
            <Modal open={openPlanModal} onClose={() => setOpenPlanModal(false)}>
              <Box
                sx={{
                  p: 2,
                  width: '100%',
                  height: '100%',
                  overflowY: 'auto',
                  backgroundColor: 'background.paper',
                  position: 'relative',
                }}
              >
                <IconButton
                  onClick={() => setOpenPlanModal(false)}
                  sx={{ position: 'absolute', right: 8, top: 14 }}
                >
                  <Close />
                </IconButton>

                <CompanyPlanInfo companyId={company.id} />
              </Box>
            </Modal>
          )}
        </>
      )}
    </>
  );
};

function SectionDetails({ children, title, ...boxProps }: SectionDetailsProps) {
  return (
    <Box display="flex" flexDirection="column" gap={2} {...boxProps}>
      {title && (
        <Typography variant="body1" component="h1" fontWeight={500}>
          {title}
        </Typography>
      )}

      {children}
    </Box>
  );
}

function DisabledTextField(props: CustomTextFieldProps) {
  return <CustomTextField {...props} variant="standard" fullWidth disabled />;
}

function SuspendPlanButtons() {
  const { t } = useTranslation();
  const { setValue, formState } = useFormContext();

  const handleClickCancel = () => setValue('suspend_plan', false);

  return (
    <Box
      sx={{
        backgroundColor: 'background.paper',
        position: { xs: 'fixed', md: 'absolute' },
        width: { xs: '100%', md: '396px' },
        bottom: 0,
        right: { xs: 0, md: 21 },
        transform: { xs: 'none', md: 'translateX(80%)' },
        height: 'fit-content',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2,
        p: { xs: '16px 32px', md: 0 },
        boxShadow: { xs: '0px 0px 4px 0px #00000040', md: 'none' },
      }}
    >
      <Button
        onClick={handleClickCancel}
        variant="outlined"
        sx={{ textTransform: 'none' }}
        fullWidth
      >
        {t('Cancelar')}
      </Button>

      <Button
        type="submit"
        loading={formState.isSubmitting}
        variant="contained"
        sx={{ textTransform: 'none' }}
        fullWidth
      >
        {t('Suspender plano')}
      </Button>
    </Box>
  );
}

export default CompanyRegistrationData;
