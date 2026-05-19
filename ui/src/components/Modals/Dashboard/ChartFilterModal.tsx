'use client';

import { Fragment, memo, ReactNode, UIEvent, useState } from 'react';
import {
  Controller,
  FieldValues,
  useFormContext,
  UseFormReset,
} from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { CustomFormDatePicker } from '@/components/Modals/Module/List/FilterModal/DatesFilter';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import useDebounce from '@/hooks/useDebounce';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import useSelectWithPagedOptions from '@/hooks/useSelectWithPagedOptions';
import { ICompanyPartner } from '@/types/api/companyPartners';
import { IUser } from '@/types/api/users';
import { getDashboardFilterSchema } from '@/validators/dashboard';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close, ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Fade,
  IconButton,
  Modal,
  TextField,
  Typography,
} from '@mui/material';

interface IChartsFilterModalProps {
  open: boolean;
  onClose: () => void;
}

const TIMEOUT = 100;

const ChartsFilterModal = (props: IChartsFilterModalProps) => {
  const { onClose, open } = props;

  const { t } = useTranslation();
  const debouncedOpen = useDebounce(open, TIMEOUT);
  const [isResetting, setIsResetting] = useState(false);
  const { filters, getMetrics } = useDashboardMetrics();

  const [responsibleUsers, loadingResponsibles] = useFirstDataFetch<IUser[]>({
    url: '/auth/users/',
  });

  const usersRows =
    responsibleUsers?.map(({ id, name }) => ({
      label: name,
      value: id,
    })) ?? [];

  const {
    options: companyPartners,
    isFetchingInitial,
    isFetchingMore,
    isSearching,
    onScrollList,
    openSelect,
    onSearchChange,
  } = useSelectWithPagedOptions<ICompanyPartner>({
    url: '/api/company_partners/',
    initialOptionId: Number(filters.company_partner) || undefined,
    params: { page_size: 10 },
  });

  const handleReset = (resetFn: UseFormReset<FieldValues>) => {
    return async () => {
      setIsResetting(true);
      resetFn({});
      await getMetrics();
      setIsResetting(false);
      onClose();
    };
  };

  const partnersRows =
    companyPartners?.map(({ id, name }) => ({
      label: name,
      value: id,
    })) ?? [];

  const handleSubmit = async (values: FieldValues) => {
    await getMetrics(onlyExistingValues(values));
    onClose();
  };

  const containerSx = {
    borderRadius: 3,
    position: 'relative',
    width: 'min(750px, 100%)',
    backgroundColor: 'background.paper',
    display: 'flex',
    flexDirection: 'column',
    pt: 7,
  };

  const defaultValues = {
    city: filters.city ?? '',
    responsible_user: filters.responsible_user ?? null,
    company_partner: filters.company_partner ?? null,
    created_at__gt: new Date(filters.created_at__gt),
    created_at__lte: new Date(filters.created_at__lte),
  };

  const schema = getDashboardFilterSchema();

  return (
    <Modal
      open={debouncedOpen}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Fade in={debouncedOpen} timeout={TIMEOUT}>
        <CustomForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          resolver={zodResolver(schema)}
          sx={containerSx}
        >
          {({ reset, formState: { isSubmitting } }) => (
            <>
              <IconButton
                onClick={onClose}
                sx={{ position: 'absolute', top: 5, right: 5 }}
              >
                <Close />
              </IconButton>

              <Box
                display="flex"
                justifyContent="space-between"
                sx={{ boxShadow: '0px 1px 1px 0px #0000001A', px: 2 }}
              >
                <Typography variant="h6">{t('Filtros')}</Typography>

                <Button onClick={handleReset(reset)}>
                  {t('Limpar todos')}
                </Button>
              </Box>

              <Box
                display="flex"
                flexDirection="column"
                sx={{ gap: 2, p: 2, pb: 3 }}
              >
                <CustomAccordion title={t('Dados do responsável')}>
                  <ResponsibleUsersFilter
                    options={usersRows}
                    loading={loadingResponsibles}
                  />
                </CustomAccordion>

                <CustomAccordion title={t('Parceiro')}>
                  <PartnerFilter
                    options={partnersRows}
                    isFetchingInitial={isFetchingInitial}
                    isFetchingMore={isFetchingMore}
                    isSearching={isSearching}
                    onChangeSearch={onSearchChange}
                    onOpen={openSelect}
                    onScroll={onScrollList}
                  />
                </CustomAccordion>

                <CustomAccordion title={t('Cidade')}>
                  <CustomTextField name="city" label={t('Cidade')} fullWidth />
                </CustomAccordion>

                <DatesFilterSection />

                <Button
                  loading={isSubmitting || isResetting}
                  type="submit"
                  variant="contained"
                  sx={{ alignSelf: 'end', width: 'fit-content', px: 7 }}
                >
                  {t('Pesquisar')}
                </Button>
              </Box>
            </>
          )}
        </CustomForm>
      </Fade>
    </Modal>
  );
};

type ResponsibleUsersFilterProps = {
  options: Array<{ label: string; value: string | number }>;
  loading?: boolean;
};

function ResponsibleUsersFilter(props: ResponsibleUsersFilterProps) {
  const { options, loading } = props;

  const { t } = useTranslation();
  const { control } = useFormContext();

  const getValue = (fieldValue: string | number) => {
    return options.find(({ value }) => value === Number(fieldValue)) ?? null;
  };

  const popperProps = {
    sx: { boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important' },
  };

  return (
    <Controller
      name="responsible_user"
      control={control}
      render={({ field, fieldState: { error } }) => (
        <Autocomplete
          {...field}
          disablePortal
          loading={loading}
          value={getValue(field.value)}
          noOptionsText={t('Nenhum resultado encontrado')}
          options={options}
          getOptionLabel={({ label }) => label}
          getOptionKey={({ value }) => value}
          renderInput={(p) => (
            <TextField
              {...p}
              label={t('Responsável')}
              variant="standard"
              error={!!error}
              helperText={error?.message}
            />
          )}
          loadingText={<CustomLoading />}
          isOptionEqualToValue={(opt, { value }) => opt.value === value}
          onChange={(_, newOpt) => field.onChange(newOpt?.value || null)}
          slotProps={{ popper: popperProps }}
          autoHighlight
          fullWidth
        />
      )}
    />
  );
}

type PartnerFilterProps = {
  options: Array<{ label: string; value: number }>;
  isFetchingInitial: boolean;
  isFetchingMore: boolean;
  isSearching: boolean;
  onOpen: () => void;
  onScroll: (event: UIEvent<HTMLUListElement>) => void;
  onChangeSearch: (search: string) => void;
};

function PartnerFilter(props: PartnerFilterProps) {
  const {
    onOpen,
    onScroll,
    onChangeSearch,
    options,
    isFetchingMore,
    isFetchingInitial,
    isSearching,
  } = props;

  const { t } = useTranslation();
  const { control } = useFormContext();

  const slotProps = {
    popper: { sx: { boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important' } },
    listbox: { role: 'list-box', sx: { maxHeight: 300 }, onScroll },
  };

  const isLastOption = (value: number) => {
    return value === options[options.length - 1].value;
  };

  const getValue = (fieldValue: string | number) => {
    return options.find(({ value }) => value === Number(fieldValue)) ?? null;
  };

  return (
    <Controller
      name="company_partner"
      control={control}
      render={({ field, fieldState: { error } }) => (
        <Autocomplete
          {...field}
          disablePortal
          value={getValue(field.value)}
          noOptionsText={t('Nenhum resultado encontrado')}
          options={isSearching ? [] : options}
          getOptionLabel={({ label }) => label}
          getOptionKey={({ value }) => value}
          onOpen={onOpen}
          renderInput={(p) => (
            <TextField
              {...p}
              label={t('Parceiro')}
              variant="standard"
              error={!!error}
              helperText={error?.message}
            />
          )}
          autoHighlight
          fullWidth
          loading={isFetchingInitial || isSearching}
          loadingText={<CustomLoading />}
          isOptionEqualToValue={(opt, { value }) => opt.value === value}
          onChange={(_, newValue) => field.onChange(newValue?.value ?? null)}
          onInputChange={(_, value, reason) => {
            if (reason === 'reset') return;
            onChangeSearch(value);
          }}
          slotProps={slotProps}
          renderOption={(props, { value, label }) => (
            <Fragment key={value}>
              <li {...props} key={value}>
                {label}
              </li>
              {isFetchingMore && isLastOption(value) && <CustomLoading />}
            </Fragment>
          )}
        />
      )}
    />
  );
}

function DatesFilterSection() {
  const { t } = useTranslation();
  const { watch } = useFormContext();

  const initialDate = watch('created_at__gt');
  const endDate = watch('created_at__lte');

  const minDateForEnd =
    initialDate && !isNaN(new Date(initialDate).valueOf())
      ? new Date(initialDate)
      : undefined;

  const maxDateForInitial =
    endDate && !isNaN(new Date(endDate).valueOf())
      ? new Date(endDate)
      : new Date();

  return (
    <CustomAccordion title={t('Data de criação')}>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2}>
        <CustomFormDatePicker
          name="created_at__gt"
          label={t('Período inicial')}
          maxDate={maxDateForInitial}
        />

        <CustomFormDatePicker
          name="created_at__lte"
          label={t('Período final')}
          minDate={minDateForEnd}
          maxDate={new Date()}
        />
      </Box>
    </CustomAccordion>
  );
}

type CustomAccordionProps = { children: ReactNode; title: string };

function CustomAccordion({ children, title }: CustomAccordionProps) {
  return (
    <Accordion
      sx={{ '&:before': { display: 'none' } }}
      elevation={0}
      defaultExpanded
      disableGutters
    >
      <AccordionSummary
        expandIcon={<ExpandMore color="primary" />}
        sx={{
          flexDirection: 'row-reverse',
          gap: 1,
          p: 0,
          '.MuiAccordionSummary-content': {
            justifyContent: 'space-between',
            alignItems: 'center',
            m: '0',
          },
        }}
      >
        <Typography color="primary" variant="subtitle2">
          {title}
        </Typography>
      </AccordionSummary>

      <AccordionDetails sx={{ p: 0, pb: 2, width: '100%' }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
}

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center" my={1}>
      <CircularProgress size={20} sx={{ m: '0 auto', mb: 2 }} />
    </Box>
  );
}

function onlyExistingValues(values: Record<string, string>) {
  return Object.entries(values).reduce(
    (acc, [key, value]) => {
      if (!!value) acc[key] = value;
      return acc;
    },
    {} as Record<string, string>,
  );
}

export default memo(ChartsFilterModal);
