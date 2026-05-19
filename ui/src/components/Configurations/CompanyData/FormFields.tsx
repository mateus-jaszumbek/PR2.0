'use client';
import {
  Fragment,
  HTMLAttributes,
  UIEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CompanyLogo from '@/components/Configurations/CompanyData/Logo';
import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import useDebounce from '@/hooks/useDebounce';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination, PaginationWithLoading } from '@/types/api';
import { ICity, IState, ViaCepResponse } from '@/types/api/geo';
import {
  inputCepMask,
  inputCnpjMask,
  inputCpfMask,
  withCustomBRCellPhoneOnlyCountry,
  withCustomBRResidentialPhoneOnlyCountry,
} from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Search } from '@mui/icons-material';
import {
  Autocomplete,
  Box,
  CircularProgress,
  FormControlLabel,
  IconButton,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

export const CompanyEntityType = {
  LegalEntity: 'legal_entity',
  Individual: 'individual',
} as const;

const BrazilCountry = 'Brasil' as const;
type LocationFromZipcode = { state: IState | null; city: ICity | null };

const CompanyDataFormFields = () => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { control, watch, getValues, setValue, trigger, formState } =
    useFormContext();

  const firstRender = useRef(true);
  const abortController = useRef<AbortController>(new AbortController());
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const debouncedCitySearchQuery = useDebounce(citySearchQuery, 500);
  const [locationFromZipcode, setLocationFromZipcode] =
    useState<LocationFromZipcode>({ state: null, city: null });

  const [statesInput, setStates] = useState<PaginationWithLoading<IState>>({
    next: null,
    count: 0,
    previous: null,
    isLoading: false,
    results: [],
  });
  const [citiesInput, setCitiesInput] = useState<PaginationWithLoading<ICity>>({
    next: null,
    count: 0,
    previous: null,
    isLoading: false,
    results: [],
  });

  const selectedState = statesInput.results.find(
    ({ name }) => name === watch('state'),
  );

  const defaultState = formState.defaultValues?.state;
  const defaultCity = formState.defaultValues?.city;

  const initialLocations = {
    ...(!!defaultState && {
      state: { id: 0.1, name: defaultState, isFromApi: false },
    }),
    ...(!!defaultCity && {
      city: { id: 0.1, name: defaultCity, isFromApi: false },
    }),
  };

  const handleOpenStates = async () => {
    if (statesInput.isLoading) return;
    if (statesInput.results.length > 0) return;

    setStates((prev) => ({ ...prev, isLoading: true }));
    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<IState>>('/api/states/');
      return data;
    }).finally(() => setStates((prev) => ({ ...prev, isLoading: false })));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setStates((prev) => ({ ...prev, ...response }));
  };

  const handleOpenCities = async () => {
    if (citiesInput.results.length > 0) return;
    abortController.current.abort();
    abortController.current = new AbortController();
    const signal = abortController.current.signal;

    setCitiesInput((prev) => ({ ...prev, isLoading: true }));
    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<ICity>>(
        `/api/cities/?state__id=${selectedState?.id}`,
        { signal },
      );
      return data;
    }).finally(() => setCitiesInput((prev) => ({ ...prev, isLoading: false })));

    if (signal.aborted) return;

    if (error) {
      Toast('error', error.message);
      return;
    }

    setCitiesInput((prev) => ({ ...prev, ...response }));
  };

  const handleScrollCities = async (event: UIEvent<HTMLUListElement>) => {
    if (citiesInput.isLoading) return;
    if (!citiesInput.next) return;
    const listBoxEl = event.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = listBoxEl;
    const isBoxBottom = scrollTop >= scrollHeight - clientHeight - 2;

    if (!isBoxBottom) return;

    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<ICity>>(citiesInput.next!);
      return data;
    });
    if (error) {
      Toast('error', error.message);
      return;
    }

    setCitiesInput((prev) => {
      const newLocations = response.results.filter(
        (city) => !prev.results.some(({ id }) => id === city.id),
      );
      const results = [...prev.results, ...newLocations];
      return { ...prev, ...response, results };
    });
    listBoxEl.scrollTo(0, scrollTop);
  };

  const handleSearchZipcode = async () => {
    await trigger('zipcode');
    if (formState.errors['zipcode']) return;

    setIsLoading(true);
    const [response, error] = await handleErrorAsync(async () => {
      const zipcode = (getValues('zipcode') as string).replace(/\D/g, '');
      const endpoint = `https://viacep.com.br/ws/${zipcode}/json/`;
      const { data } = await api.get<ViaCepResponse>(endpoint);

      if ('erro' in data)
        throw new Error(t('CEP não encontrado na base de dados'));

      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setValue('state', response.estado);
    setValue('city', response.localidade);
    setValue('street', response.logradouro);
    setValue('neighbourhood', response.bairro);
    setValue('country', BrazilCountry);

    setCitiesInput((prev) => ({ ...prev, results: [] }));
    setLocationFromZipcode({
      state: { id: 0, name: response.estado, code: '' } as IState,
      city: { id: 0, name: response.localidade, code: '', state: 0 } as ICity,
    });
  };

  const statesList = [
    ...statesInput.results.map((state) => ({ ...state, isFromApi: true })),
    ...(initialLocations.state ? [initialLocations.state] : []),
    ...(locationFromZipcode.state
      ? [{ ...locationFromZipcode.state, isFromApi: false }]
      : []),
  ];

  const citiesList = [
    ...citiesInput.results.map((city) => ({ ...city, isFromApi: true })),
    ...(initialLocations.city ? [initialLocations.city] : []),
    ...(locationFromZipcode.city
      ? [{ ...locationFromZipcode.city, isFromApi: false }]
      : []),
  ];

  const isLastCity = (id: number) => {
    return id === citiesInput.results[citiesInput.results.length - 1].id;
  };

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    const searchCities = async () => {
      abortController.current.abort();
      abortController.current = new AbortController();
      const signal = abortController.current.signal;

      setCitiesInput((prev) => ({ ...prev, results: [], isLoading: true }));
      const [response, error] = await handleErrorAsync(async () => {
        const params = new URLSearchParams({
          state__id: selectedState?.id.toString() || '',
          ...(debouncedCitySearchQuery && { name: debouncedCitySearchQuery }),
        });

        const { data } = await api.get<IApiPagination<ICity>>(
          `/api/cities/?${params}`,
          { signal },
        );
        return data;
      }).finally(() =>
        setCitiesInput((prev) => ({ ...prev, isLoading: false })),
      );

      if (signal.aborted) return;

      if (error) {
        Toast('error', error.message);
        return;
      }

      setCitiesInput((prev) => {
        const newLocations = response.results.filter(
          (city) => !prev.results.some(({ id }) => id === city.id),
        );
        const results = [...prev.results, ...newLocations];
        return { ...prev, ...response, results };
      });
    };

    (async () => await searchCities())();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCitySearchQuery]);

  return (
    <Box display="flex" flexDirection="column" justifyContent="space-between">
      <Box
        sx={{
          my: { xs: 0, md: 2 },
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'center',
          gap: 4,
        }}
      >
        <Typography variant="h6">{t('Dados da empresa')}</Typography>

        <Controller
          rules={{ required: true }}
          control={control}
          name="entity_type"
          render={({ field }) => (
            <RadioGroup
              {...field}
              sx={{ flexDirection: 'row', gap: 1, alignSelf: 'start' }}
            >
              <FormControlLabel
                disabled={field.disabled}
                label={t('Pessoa Física')}
                value={CompanyEntityType.Individual}
                control={<Radio />}
                slotProps={{
                  typography: {
                    variant: 'caption',
                    sx: { lineHeight: 'unset' },
                  },
                }}
              />
              <FormControlLabel
                disabled={field.disabled}
                label={t('Pessoa Jurídica')}
                value={CompanyEntityType.LegalEntity}
                control={<Radio />}
                slotProps={{
                  typography: {
                    variant: 'caption',
                    sx: { lineHeight: 'unset' },
                  },
                }}
              />
            </RadioGroup>
          )}
        />
      </Box>

      <Grid container spacing={2.5} columns={12} sx={{ mt: 2 }}>
        <Grid size={12}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column-reverse', md: 'row' },
              gap: { xs: 1.5, md: 3 },
            }}
          >
            <Box flex={1} alignSelf="center" width="100%">
              {watch('entity_type') === CompanyEntityType.LegalEntity && (
                <CustomFormInputMask
                  name="cnpj"
                  mask={inputCnpjMask}
                  label={t('CNPJ')}
                  fullWidth
                />
              )}
              {watch('entity_type') === CompanyEntityType.Individual && (
                <CustomFormInputMask
                  name="cpf"
                  mask={inputCpfMask}
                  label={t('CPF')}
                  fullWidth
                />
              )}
            </Box>

            <Box flex={1} alignSelf="center">
              <CompanyLogo canEdit={!formState.disabled} />
            </Box>
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <CustomTextField
            name="full_name"
            label={t('Razão social')}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <CustomTextField
            name="display_name"
            label={t('Nome fantasia')}
            fullWidth
          />
        </Grid>
      </Grid>

      <Typography variant="h6" sx={{ mt: 3 }}>
        {t('Contato')}
      </Typography>

      <Grid container spacing={2.5} columns={12}>
        <Grid size={{ xs: 12, md: 6 }}>
          <CustomTextField name="email" label={t('E-mail')} fullWidth />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <CustomTextField name="website_url" label={t('Site')} fullWidth />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <CustomFormPhoneInput
            countries={withCustomBRResidentialPhoneOnlyCountry}
            name="alternative_phone"
            label={t('Telefone')}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <CustomFormPhoneInput
            countries={withCustomBRCellPhoneOnlyCountry}
            name="phone"
            label={t('Celular')}
            fullWidth
          />
        </Grid>
      </Grid>

      <Typography variant="h6" sx={{ mt: 3 }}>
        {t('Endereço')}
      </Typography>

      <Grid container spacing={2.5} columns={12}>
        <Grid size={{ xs: 12, md: 4 }}>
          <CustomFormInputMask
            label={t('CEP')}
            name="zipcode"
            mask={inputCepMask}
            slotProps={{
              input: {
                endAdornment: (
                  <IconButton onClick={handleSearchZipcode} size="small">
                    <Search fontSize="small" />
                  </IconButton>
                ),
              },
            }}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <CustomTextField name="street" label={t('Logradouro')} fullWidth />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CustomTextField name="number" label={t('Número')} fullWidth />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CustomTextField name="neighbourhood" label={t('Bairro')} fullWidth />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CustomTextField
            name="complement"
            label={t('Complemento')}
            multiline
            fullWidth
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Controller
            name="state"
            control={control}
            render={({ field: { value, ...field } }) => (
              <Autocomplete
                {...field}
                value={statesList.find(({ name }) => name === value) ?? null}
                disablePortal
                noOptionsText={t('Nenhum resultado encontrado')}
                options={statesList}
                getOptionLabel={({ name }) => name}
                onChange={(_, newValue) => {
                  setValue('state', newValue?.name || '');
                  setValue('city', '');
                  setValue('country', BrazilCountry);
                  setCitiesInput((prev) => ({ ...prev, results: [] }));
                }}
                onOpen={handleOpenStates}
                renderInput={(p) => (
                  <TextField {...p} label={t('Estado')} variant="standard" />
                )}
                autoHighlight
                fullWidth
                loading={statesInput.isLoading}
                slotProps={{
                  popper: { sx: { ...paperShadow } },
                  listbox: {
                    component: (props) => (
                      <CustomListBox
                        {...props}
                        loading={statesInput.isLoading}
                      />
                    ),
                  },
                }}
                renderOption={(props, { id, name, isFromApi }) =>
                  isFromApi && (
                    <li {...props} key={id}>
                      {name}
                    </li>
                  )
                }
              />
            )}
          />
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Controller
            name="city"
            disabled={!selectedState}
            control={control}
            render={({ field: { value, onChange, ...field } }) => (
              <Autocomplete
                {...field}
                value={citiesList.find(({ name }) => name === value) ?? null}
                disablePortal
                noOptionsText={t('Nenhum resultado encontrado')}
                onChange={(_, newValue) => onChange(newValue?.name || '')}
                options={citiesInput.isLoading ? [] : citiesList}
                getOptionLabel={({ name }) => name}
                onOpen={handleOpenCities}
                loading={citiesInput.isLoading}
                loadingText={<CustomLoading />}
                onInputChange={(_, value, reason) => {
                  if (selectedState) {
                    setCitiesInput((prev) => ({ ...prev, isLoading: true }));
                  }
                  if (reason === 'reset') return;
                  setCitySearchQuery(value);
                  setValue('city', value);
                }}
                renderInput={(p) => (
                  <TextField {...p} label={t('Cidade')} variant="standard" />
                )}
                autoHighlight
                fullWidth
                slotProps={{
                  popper: { sx: { ...paperShadow } },
                  listbox: { role: 'list-box', onScroll: handleScrollCities },
                }}
                renderOption={(props, { id, name, isFromApi }) =>
                  isFromApi && (
                    <Fragment key={id}>
                      <li {...props} key={id}>
                        {name}
                      </li>

                      {isLastCity(id) && citiesInput.next && <CustomLoading />}
                    </Fragment>
                  )
                }
              />
            )}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <CustomTextField
            name="country"
            label={t('País')}
            disabled
            fullWidth
          />
        </Grid>
      </Grid>
    </Box>
  );
};

interface ICustomListBoxProps extends HTMLAttributes<HTMLUListElement> {
  loading: boolean;
  loadingMore?: boolean;
}

function CustomListBox(props: ICustomListBoxProps) {
  const { children, loading, loadingMore = false, ...ulProps } = props;

  return (
    <ul {...ulProps}>
      {loading && (
        <Box display="flex" justifyContent="center" my={1}>
          <CircularProgress size={20} sx={{ m: '0 auto' }} />
        </Box>
      )}

      {!loading && children}

      {loadingMore && (
        <Box display="flex" justifyContent="center" my={1}>
          <CircularProgress size={20} sx={{ m: '0 auto' }} />
        </Box>
      )}
    </ul>
  );
}

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center" my={1}>
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default CompanyDataFormFields;
