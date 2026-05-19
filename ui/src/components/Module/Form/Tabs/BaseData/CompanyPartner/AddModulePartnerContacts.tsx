import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICompanyPartner } from '@/types/api/companyPartners';
import {
  IModuleCompanyPartner,
  IModuleCompanyPartnerContact,
} from '@/types/api/module';
import { handleErrorAsync } from '@/utils/handlers';
import { ExpandMore } from '@mui/icons-material';
import {
  Autocomplete,
  Box,
  Chip,
  ChipProps,
  CircularProgress,
  TextField,
} from '@mui/material';

interface IAddModuleCompanyPartnerContactsProps {
  partner: IModuleCompanyPartner;
  contacts: IModuleCompanyPartnerContact[];
  onAddContacts: (contacts: IModuleCompanyPartnerContact[]) => void;
}

function AddModuleCompanyPartnerContacts(
  props: IAddModuleCompanyPartnerContactsProps,
) {
  const hasMorePartners = useRef(true);
  const { partner, onAddContacts, contacts } = props;
  const { t } = useTranslation();
  const [partnerContacts, setPartnerContacts] = useState(contacts);
  const [isLoading, setIsLoading] = useState(false);

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  const placeholder =
    partner.responsible_contacts.length === 0 ? t('Indefinido(a)') : '';

  const handleOpen = async () => {
    if (partnerContacts.length > contacts.length) return;
    if (!hasMorePartners.current) return;

    setIsLoading(true);
    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<ICompanyPartner>(
        `/api/company_partners/${partner.id}/`,
      );
      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    hasMorePartners.current = false;
    setPartnerContacts(
      response.contacts.map((c) => ({ id: c.id!, name: c.name })),
    );
  };

  return (
    <Autocomplete
      multiple
      value={partner.responsible_contacts}
      onOpen={handleOpen}
      options={!isLoading ? partnerContacts : []}
      isOptionEqualToValue={(opt, value) => opt.id === value.id}
      loading={isLoading}
      loadingText={<CustomLoading />}
      noOptionsText={t('Nenhum resultado encontrado')}
      getOptionLabel={(option) => option.name}
      popupIcon={<ExpandMore />}
      slotProps={{ popper: { sx: { ...paperShadow } } }}
      onChange={(_, value) => value && onAddContacts(value)}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t('Contatos')}
          placeholder={placeholder}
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

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center">
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default AddModuleCompanyPartnerContacts;
