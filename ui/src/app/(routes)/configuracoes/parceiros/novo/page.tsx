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
import { useRouter } from 'next/navigation';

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

function PartnerFormFields({
  contacts = [],
  setContacts = () => {},
}: {
  contacts?: ICompanyPartnerContact[];
  setContacts?: Dispatch<SetStateAction<ICompanyPartnerContact[]>>;
}) {
  const { t } = useTranslation();
  const { setValue, unregister } = useFormContext();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [removedContactIdx, setRemovedContactIdx] = useState<number | null>(
    null,
  );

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
    setContacts((prev) => prev.filter((_, i) => i !== idx));
    setRemovedContactIdx(idx);
  };

  useEffect(() => {
    contacts.forEach((contact, idx) => {
      setValue(`contacts.${idx}.name`, contact.name);
      setValue(`contacts.${idx}.email`, contact.email);
      setValue(`contacts.${idx}.phone`, contact.phone);
    });

    if (removedContactIdx !== null) {
      unregister(`contacts.${contacts.length}.name`);
      unregister(`contacts.${contacts.length}.email`);
      unregister(`contacts.${contacts.length}.phone`);
      setRemovedContactIdx(null);
    }
  }, [contacts, setValue, unregister, removedContactIdx]);

  const partnersType = [
    { value: 'partner', name: 'Corretor' },
    { value: 'broker', name: 'Vendedor externo' },
    { value: 'consultancy', name: 'Assessoria' },
  ];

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
          {contacts.map((field, idx) => (
            <Box key={idx}>
              <Box display="flex" alignItems="center">
                <Typography
                  variant="subtitle2"
                  sx={{ width: mdDown ? '100%' : '20%' }}
                >
                  {t('Contato {{idx}}', { idx: idx + 1 })}
                </Typography>
                {contacts.length !== 1 && idx !== 0 && mdDown && (
                  <IconButton
                    color="error"
                    onClick={() => handleRemoveContact(idx)}
                    sx={{ px: 1 }}
                  >
                    <DeleteOutline />
                  </IconButton>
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
                />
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
                  <IconButton
                    color="error"
                    onClick={() => handleRemoveContact(idx)}
                    sx={{ px: 1 }}
                  >
                    <DeleteOutline />
                  </IconButton>
                )}
              </Box>
            </Box>
          ))}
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

export default function NewCompanyPartner() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const router = useRouter();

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
      const data = api.post<ICreateCompanyPartner>(
        `/api/company_partners/`,
        formData,
      );

      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Parceiro criado com sucesso!'));
    router.push(ROUTES.settings.partners.index);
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
            {t('Adicionar parceiro')}
          </Typography>
        </Breadcrumbs>
      )}
      <CustomForm
        onSubmit={handleSubmit}
        defaultValues={initialCompanyPartner}
        resolver={zodResolver(companyPartnerSchema)}
      >
        {({ formState: { isSubmitting } }) => (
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
            >
              {t('Salvar')}
            </Button>
          </Box>
        )}
      </CustomForm>
    </Box>
  );
}
