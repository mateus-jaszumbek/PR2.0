'use client';
import {
  ChangeEvent,
  Dispatch,
  SetStateAction,
  useEffect,
  useState,
} from 'react';
import { FieldValues, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import {
  ICompanyPartnerContact,
  ICreateCompanyPartner,
} from '@/types/api/companyPartners';
import { ROUTES, withCustomBRCellPhoneOnlyCountry } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { companyPartnerSchema } from '@/validators/companyPartner';
import { zodResolver } from '@hookform/resolvers/zod';
import { Add, DeleteOutline, KeyboardBackspace } from '@mui/icons-material';
import type { SelectChangeEvent } from '@mui/material';
import {
  Box,
  Breadcrumbs,
  Button,
  IconButton,
  MenuItem,
  Typography,
  useMediaQuery,
} from '@mui/material';
import Tooltip from '@mui/material/Tooltip';

function PartnerFormFields({
  contacts = [],
  setContacts = () => {},
}: {
  contacts?: ICompanyPartnerContact[];
  setContacts?: Dispatch<SetStateAction<ICompanyPartnerContact[]>>;
}) {
  const { t } = useTranslation();
  const { setValue, unregister } = useFormContext();
  const { setIsLoading } = useLoading();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const searchParams = useSearchParams();
  const idPartner = searchParams.get('idPartner');

  const [removedContactIdx, setRemovedContactIdx] = useState<number | null>(
    null,
  );
  const [openTooltipNameIdx, setOpenTooltipNameIdx] = useState<number | null>(
    null,
  );
  const [openTooltipDeleteIdx, setOpenTooltipDeleteIdx] = useState<
    number | null
  >(null);

  const handleChangeType = (
    event: SelectChangeEvent<unknown>,
    _child?: React.ReactNode,
  ) => {
    setValue('partnership_type', event.target.value);
  };

  const handleContactChange = (idx: number, field: string, value: string) => {
    setContacts((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const handleAddContact = () => {
    setContacts((prev) => [
      ...prev,
      { name: '', email: '', phone: '', has_analysis_partnerships: false },
    ]);
  };

  const handleRemoveContact = (idx: number) => {
    setRemovedContactIdx(idx);
    setContacts((prev) => prev.filter((_, i) => i !== idx));
  };

  const partnersType = [
    { value: 'partner', name: 'Corretor' },
    { value: 'broker', name: 'Vendedor externo' },
    { value: 'consultancy', name: 'Assessoria' },
  ];

  useEffect(() => {
    const fields = ['name', 'email', 'phone'];
    const maxIdx = Math.max(
      contacts.length,
      removedContactIdx !== null ? removedContactIdx + 1 : 0,
    );
    for (let idx = 0; idx < maxIdx; idx++) {
      fields.forEach((field) => {
        unregister(`contacts.${idx}.${field}`);
      });
    }
    contacts.forEach((contact, idx) => {
      setValue(`contacts.${idx}.name`, contact.name);
      setValue(`contacts.${idx}.email`, contact.email);
      setValue(`contacts.${idx}.phone`, contact.phone);
    });
    setRemovedContactIdx(null);
  }, [contacts, setValue, unregister, removedContactIdx]);

  useEffect(() => {
    setValue('contacts', contacts);
  }, [contacts, setValue]);

  useEffect(() => {
    if (!idPartner) return;
    setIsLoading(true);
    (async () => {
      const [partnerData, error] = await handleErrorAsync(async () => {
        const { data } = await api.get(`/api/company_partners/${idPartner}/`);
        return data;
      });
      setIsLoading(false);
      if (error) {
        Toast('error', error.message);
        return;
      }

      if (setValue) {
        setValue('name', partnerData.name || '');
        setValue('email', partnerData.email || '');
        setValue('phone', partnerData.phone || '');
        setValue('partnership_type', partnerData.partnership_type || '');
      }
      setContacts(
        Array.isArray(partnerData.contacts) && partnerData.contacts.length > 0
          ? partnerData.contacts.map((contact: ICompanyPartnerContact) => ({
              name: contact.name || '',
              email: contact.email || '',
              phone: contact.phone || '',
              has_analysis_partnerships: !!contact.has_analysis_partnerships,
            }))
          : [
              {
                name: '',
                email: '',
                phone: '',
                has_analysis_partnerships: false,
              },
            ],
      );

      if (
        Array.isArray(partnerData.contacts) &&
        partnerData.contacts.length > 0
      ) {
        partnerData.contacts.forEach(
          (contact: ICompanyPartnerContact, idx: number) => {
            setValue(`contacts.${idx}.name`, contact.name || '');
            setValue(`contacts.${idx}.email`, contact.email || '');
            setValue(`contacts.${idx}.phone`, contact.phone || '');
          },
        );
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idPartner, setValue]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4, mt: 1 }}>
      <CustomTextField
        name="name"
        label={t('Nome')}
        sx={{ maxWidth: { xs: '100%', md: '50%' } }}
        required
      />
      <Box
        sx={{
          display: 'flex',
          width: '100%',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Typography variant="h6">{t('Tipo de parceiros')}</Typography>
        <CustomSelect
          name="partnership_type"
          label={t('Tipo')}
          sx={{ maxWidth: { xs: '100%', md: '50%' } }}
          onChange={handleChangeType}
        >
          {partnersType.map((partnerType) => (
            <MenuItem key={partnerType.value} value={partnerType.value}>
              {partnerType.name}
            </MenuItem>
          ))}
        </CustomSelect>
      </Box>
      <Box
        sx={{
          display: 'flex',
          width: '100%',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        <Typography variant="h6">{t('Contatos')}</Typography>
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            width: mdDown ? '100%' : '50%',
            gap: 4,
          }}
        >
          {contacts.map((field, idx) => {
            const tooltipDisabled = !field.has_analysis_partnerships;

            return (
              <Box key={idx}>
                <Box display="flex" alignItems="center">
                  <Typography
                    variant="subtitle2"
                    sx={{ width: mdDown ? '100%' : '20%' }}
                  >
                    {t('Contato {{idx}}', { idx: idx + 1 })}
                  </Typography>
                  {contacts.length !== 1 && idx !== 0 && mdDown && (
                    <Tooltip
                      title={t(
                        'Você não pode excluir este contato porque está vinculado a uma análise.',
                      )}
                      disableHoverListener={tooltipDisabled}
                      placement={mdDown ? 'bottom' : 'right'}
                      leaveTouchDelay={4000}
                      open={openTooltipDeleteIdx === idx && !tooltipDisabled}
                      onOpen={() => setOpenTooltipDeleteIdx(idx)}
                      onClose={() => setOpenTooltipDeleteIdx(null)}
                    >
                      <span
                        style={{
                          pointerEvents: 'auto',
                          display: 'inline-flex',
                          width: 40,
                          height: 40,
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          if (field.has_analysis_partnerships) {
                            setOpenTooltipDeleteIdx(idx);
                          }
                        }}
                      >
                        <IconButton
                          color="error"
                          onClick={() => handleRemoveContact(idx)}
                          sx={{ px: 1 }}
                          disabled={!!field.has_analysis_partnerships}
                        >
                          <DeleteOutline />
                        </IconButton>
                      </span>
                    </Tooltip>
                  )}
                </Box>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: mdDown ? 'column' : 'row',
                    justifyContent: 'space-between',
                    gap: 2,
                    alignItems: 'center',
                    mt: 1,
                    position: 'relative',
                  }}
                >
                  <Tooltip
                    title={t(
                      'Você não pode editar o nome porque está vinculado a uma análise.',
                    )}
                    disableHoverListener={tooltipDisabled}
                    placement={mdDown ? 'bottom' : 'right'}
                    leaveTouchDelay={4000}
                    open={openTooltipNameIdx === idx && !tooltipDisabled}
                    onOpen={() => setOpenTooltipNameIdx(idx)}
                    onClose={() => setOpenTooltipNameIdx(null)}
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
                      <CustomTextField
                        name={`contacts.${idx}.name`}
                        label={t('Nome')}
                        required
                        value={field.name}
                        onChange={(e: ChangeEvent<HTMLInputElement>) =>
                          handleContactChange(idx, 'name', e.target.value)
                        }
                        fullWidth
                        disabled={!!field.has_analysis_partnerships}
                      />
                      {mdDown && field.has_analysis_partnerships && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            zIndex: 2,
                            background: 'transparent',
                            cursor: 'pointer',
                          }}
                          onClick={() => setOpenTooltipNameIdx(idx)}
                        />
                      )}
                    </span>
                  </Tooltip>
                  <CustomTextField
                    name={`contacts.${idx}.email`}
                    label={t('E-mail')}
                    value={field.email}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      handleContactChange(idx, 'email', e.target.value)
                    }
                    fullWidth
                  />
                  <CustomFormPhoneInput
                    countries={withCustomBRCellPhoneOnlyCountry}
                    name={`contacts.${idx}.phone`}
                    label={t('Celular')}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      handleContactChange(idx, 'phone', e.target.value)
                    }
                    fullWidth
                  />
                  {contacts.length !== 1 && idx !== 0 && !mdDown && (
                    <Tooltip
                      title={t(
                        'Você não pode excluir este contato porque está vinculado a uma análise.',
                      )}
                      disableHoverListener={tooltipDisabled}
                      placement={mdDown ? 'bottom' : 'right'}
                      leaveTouchDelay={4000}
                      open={openTooltipDeleteIdx === idx && !tooltipDisabled}
                      onOpen={() => setOpenTooltipDeleteIdx(idx)}
                      onClose={() => setOpenTooltipDeleteIdx(null)}
                    >
                      <span
                        style={{
                          pointerEvents: 'auto',
                          display: 'inline-flex',
                          width: 24,
                          height: 40,
                          position: 'absolute',
                          right: -40,
                        }}
                      >
                        <IconButton
                          color="error"
                          onClick={() => handleRemoveContact(idx)}
                          sx={{ p: 0 }}
                          disabled={!!field.has_analysis_partnerships}
                        >
                          <DeleteOutline />
                        </IconButton>
                      </span>
                    </Tooltip>
                  )}
                </Box>
              </Box>
            );
          })}
          <Button
            variant="outlined"
            onClick={handleAddContact}
            sx={{ my: mdDown ? 2 : 0, width: mdDown ? '100%' : 'fit-content' }}
          >
            <Add />
            {t('Adicionar contato')}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

export default function EditCompanyPartner() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const searchParams = useSearchParams();
  const idPartner = searchParams.get('idPartner');

  const [contacts, setContacts] = useState<ICompanyPartnerContact[]>([
    { name: '', email: '', phone: '', has_analysis_partnerships: false },
  ]);
  const { setValue } = useFormContext?.() || {};

  useEffect(() => {
    if (setValue) {
      setValue('contacts', contacts);
    }
  }, [contacts, setValue]);

  const initialCompanyPartner = {
    name: '',
    partnership_type: '',
    is_active: true,
    contacts: [],
  };

  const handleSubmit = async (data: FieldValues) => {
    setIsLoading(true);

    const contactsToSend = contacts.map((contact) => {
      return {
        ...contact,
        email:
          contact.email && contact.email.trim() !== '' ? contact.email : null,
      };
    });

    const formData = {
      name: data.name,
      cnpj: data.cnpj,
      email: data.email,
      phone: data.phone,
      partnership_type: data.partnership_type,
      is_active: true,
      contacts: contactsToSend,
    };

    const [_, error] = await handleErrorAsync(async () => {
      const data = api.put<ICreateCompanyPartner>(
        `/api/company_partners/${idPartner}/`,
        formData,
      );
      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Parceiro editado com sucesso!'));
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
      }}
    >
      {!mdDown && (
        <Breadcrumbs
          aria-label="breadcrumb"
          sx={{ fontSize: '12px', color: '#000000' }}
        >
          <Link href={ROUTES.settings.index}>{t('Configurações')}</Link>
          <Link href={ROUTES.settings.partners.index}>{t('Parceiros')}</Link>
          <Typography fontSize={12} color="#808080">
            {t('Editar parceiro')}
          </Typography>
        </Breadcrumbs>
      )}
      <CustomForm
        onSubmit={handleSubmit}
        defaultValues={initialCompanyPartner}
        resolver={zodResolver(companyPartnerSchema)}
      >
        {({ formState: { isSubmitting, isValid } }) => (
          <Box
            sx={{
              position: 'relative',
            }}
          >
            <Box
              display="flex"
              flexDirection="row"
              alignItems="center"
              justifyContent={mdDown ? 'center' : 'left'}
              width="100%"
              position="relative"
            >
              {mdDown && (
                <IconButton
                  LinkComponent={Link}
                  href={ROUTES.settings.access_profiles.index}
                  sx={{ position: 'absolute', left: 0 }}
                >
                  <KeyboardBackspace />
                </IconButton>
              )}
              <Typography variant="h6">{t('Parceiro')}</Typography>
            </Box>

            <PartnerFormFields contacts={contacts} setContacts={setContacts} />

            <Button
              sx={{
                position: mdDown ? 'initial' : 'absolute',
                top: 0,
                right: 0,
                width: mdDown ? '100%' : '100px',
              }}
              variant="contained"
              type="submit"
              fullWidth={mdDown}
              loading={isSubmitting}
              disabled={!isValid || isSubmitting}
            >
              {t('Salvar')}
            </Button>
          </Box>
        )}
      </CustomForm>
    </Box>
  );
}
