'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import AddModuleCompanyPartner from '@/components/Module/Form/Tabs/BaseData/CompanyPartner/AddModulePartner';
import AddModuleCompanyPartnerContacts from '@/components/Module/Form/Tabs/BaseData/CompanyPartner/AddModulePartnerContacts';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { ICompanyPartner } from '@/types/api/companyPartners';
import {
  IModuleCompanyPartner,
  IModuleCompanyPartnerContact,
} from '@/types/api/module';
import { Add, DeleteOutline } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';

type PartnerContactsState = {
  [k: number]: IModuleCompanyPartnerContact[];
};

const ModuleCompanyPartners = () => {
  const { t } = useTranslation();
  const { module, updateModule } = useModulesForm();
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  const [isAddingPartner, setIsAddingPartner] = useState(false);
  const [partnerContacts, setPartnerContacts] = useState<PartnerContactsState>(
    {},
  );

  const hasPartners = (module?.company_partners?.length || 0) > 0;

  const handleAddPartner = (newPartner: ICompanyPartner) => {
    updateModule((prev) => {
      const partnerUpdated: IModuleCompanyPartner = {
        id: newPartner.id,
        name: newPartner.name,
        responsible_contacts: [],
      };
      if (!prev) return { company_partners: [partnerUpdated] };

      return {
        ...prev,
        company_partners: [...(prev.company_partners ?? []), partnerUpdated],
      };
    });

    setPartnerContacts((prev) => ({
      ...prev,
      [newPartner.id]: newPartner.contacts.map((c) => ({
        id: c.id!,
        name: c.name,
      })),
    }));
    setIsAddingPartner(false);
  };

  const handleAddPartnerContact = (
    partnerId: number,
    newContacts: IModuleCompanyPartnerContact[],
  ) => {
    updateModule((prev) => {
      if (!prev) return prev;
      const updatedPartners = prev.company_partners?.map((partner) => {
        if (partner.id !== partnerId) return partner;
        return { ...partner, responsible_contacts: newContacts };
      });
      return { ...prev, company_partners: updatedPartners };
    });
  };

  const handleRemovePartner = (partnerId: number) => {
    updateModule((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        company_partners: prev.company_partners?.filter(
          (p) => p.id !== partnerId,
        ),
      };
    });
  };

  useEffect(() => {
    if (!module?.company_partners) return;

    setPartnerContacts(
      module.company_partners.reduce((acc, { responsible_contacts, id }) => {
        acc[id] = responsible_contacts;
        return acc;
      }, {} as PartnerContactsState),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 0 } }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {module?.company_partners?.map((partner, i) => (
          <Box key={partner.id}>
            <PartnerHeader
              count={i + 1}
              onRemoverPartner={() => handleRemovePartner(partner.id)}
              hasPartners={hasPartners}
            />

            <Box
              sx={{
                width: 'calc(100% - 20px)',
                display: 'grid',
                gridTemplateColumns: { xs: '100%', md: '50% 50%' },
                alignItems: 'stretch',
                gap: 2,
              }}
            >
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                }}
              >
                <TextField
                  label={t('Parceiro')}
                  variant="standard"
                  value={partner.name ?? ''}
                  sx={{ flex: 1, mb: 0 }}
                  slotProps={{
                    inputLabel: { shrink: true },
                    input: { sx: { height: '100%' } },
                  }}
                  disabled
                />
              </Box>

              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                }}
              >
                <AddModuleCompanyPartnerContacts
                  partner={partner}
                  contacts={partnerContacts[partner.id] ?? []}
                  onAddContacts={(newContact) =>
                    handleAddPartnerContact(partner.id, newContact)
                  }
                />
              </Box>
            </Box>
          </Box>
        ))}

        {(!hasPartners || isAddingPartner) && (
          <Box sx={{ mb: 2 }}>
            <PartnerHeader
              count={(module?.company_partners?.length || 0) + 1}
              onRemoverPartner={() => setIsAddingPartner(false)}
              hasPartners={hasPartners}
            />
            <AddModuleCompanyPartner onAddPartner={handleAddPartner} />
          </Box>
        )}
      </Box>

      {hasPartners && !isAddingPartner && (
        <Box display="flex" justifyContent={{ xs: 'center', sm: 'end' }}>
          <Button
            variant={smUp ? 'text' : 'outlined'}
            startIcon={<Add />}
            onClick={() => setIsAddingPartner(true)}
            fullWidth={!smUp}
          >
            {t('Parceiros')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

interface IPartnerHeaderProps {
  count: number;
  onRemoverPartner: () => void;
  hasPartners?: boolean;
}

function PartnerHeader(props: IPartnerHeaderProps) {
  const { count, onRemoverPartner, hasPartners } = props;

  return (
    <Box display="flex" alignItems="center" justifyContent="space-between">
      <Box
        display="flex"
        alignItems="center"
        gap={{ xs: 0, sm: 4 }}
        sx={{
          justifyContent: { xs: 'space-between', sm: 'flex-start' },
          width: { xs: '100%', sm: 'auto' },
        }}
      >
        <PartnerCount count={count} />
      </Box>
      {hasPartners && (
        <IconButton onClick={onRemoverPartner}>
          <DeleteOutline />
        </IconButton>
      )}
    </Box>
  );
}

export function PartnerCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 2 }}>
      {t('{{count}}º Parceiro', { count, ordinal: true })}
    </Typography>
  );
}

export default ModuleCompanyPartners;
