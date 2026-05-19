'use client';

import { Fragment } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import useSelectWithPagedOptions from '@/hooks/useSelectWithPagedOptions';
import { ICompanyPartner } from '@/types/api/companyPartners';
import {
  Autocomplete,
  Box,
  CircularProgress,
  Skeleton,
  TextField,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

const ModulePartnerDataFilter = () => {
  const { watch, setValue, control } = useFormContext();
  const { t } = useTranslation();

  const currentPartnerId = watch('company_partner');

  const selectOptions = {
    url: '/api/company_partners/',
    initialOptionId: Number(currentPartnerId) || undefined,
    params: { page_size: 10 },
  };

  const {
    onScrollList: onScroll,
    onSearchChange,
    openSelect,
    isFetchingInitial,
    isFetchingMore,
    options,
  } = useSelectWithPagedOptions<ICompanyPartner>(selectOptions);

  const slotProps = {
    popper: { sx: { boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important' } },
    listbox: { role: 'list-box', sx: { maxHeight: 300 }, onScroll },
  };

  const currentPartnerObj =
    options.find(({ id }) => id === Number(currentPartnerId)) || null;
  const contacts = currentPartnerObj?.contacts || [];

  const isLastOption = (id: number) => id === options[options.length - 1].id;

  if (currentPartnerId && options.length === 0) {
    return (
      <Grid container columns={12} spacing={0} columnSpacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height="50px" />
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height="50px" />
        </Grid>
      </Grid>
    );
  }

  return (
    <Grid container columns={12} spacing={2.5}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Controller
          name="company_partner"
          control={control}
          render={({ field: { value, onChange, ...field }, fieldState }) => (
            <Autocomplete
              {...field}
              disablePortal
              value={options.find(({ id }) => id === Number(value)) ?? null}
              noOptionsText={t('Nenhum resultado encontrado')}
              options={options}
              getOptionLabel={({ name }) => name}
              onOpen={openSelect}
              renderInput={(p) => (
                <TextField
                  {...p}
                  label={t('Parceiro')}
                  variant="standard"
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
              autoHighlight
              fullWidth
              loading={isFetchingInitial}
              loadingText={<CustomLoading />}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onChange={(_, newValue) => {
                onChange(newValue?.id || null);
                setValue('company_partner__contact', null);
              }}
              onInputChange={(_, value, reason) => {
                if (reason === 'reset') return;
                onSearchChange(value);
              }}
              slotProps={slotProps}
              renderOption={(props, { id, name }) => (
                <Fragment key={id}>
                  <li {...props} key={id}>
                    {name}
                  </li>
                  {isFetchingMore && isLastOption(id) && <CustomLoading />}
                </Fragment>
              )}
            />
          )}
        />
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Controller
          name="company_partner__contact"
          control={control}
          render={({ field: { value, onChange, ...field }, fieldState }) => (
            <Autocomplete
              {...field}
              disablePortal
              value={contacts.find(({ id }) => id === Number(value)) ?? null}
              noOptionsText={t('Nenhum resultado encontrado')}
              options={contacts}
              getOptionLabel={({ name }) => name}
              onOpen={openSelect}
              renderInput={(p) => (
                <TextField
                  {...p}
                  label={t('Contato do parceiro')}
                  variant="standard"
                  error={!!fieldState.error}
                  helperText={fieldState.error?.message}
                />
              )}
              autoHighlight
              fullWidth
              disabled={!currentPartnerObj}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onChange={(_, newValue) => onChange(newValue?.id || null)}
              slotProps={{ popper: slotProps.popper }}
            />
          )}
        />
      </Grid>
    </Grid>
  );
};

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center" my={1}>
      <CircularProgress size={20} sx={{ m: '0 auto', mb: 2 }} />
    </Box>
  );
}

export default ModulePartnerDataFilter;
