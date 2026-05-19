'use client';

import { UIEvent, useEffect, useRef, useState, Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { useModulesForm } from '@/contexts/Module/ModuleForm';
import useDebounce from '@/hooks/useDebounce';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination, PaginationWithLoading } from '@/types/api';
import { ICity, IState } from '@/types/api/geo';
import { handleErrorAsync } from '@/utils/handlers';
import { Autocomplete, Box, CircularProgress, TextField } from '@mui/material';

import { ITabProps } from '..';

type LocationInputsState = {
  state: PaginationWithLoading<IState>;
  city: PaginationWithLoading<ICity>;
};

const paperShadow = {
  boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
};

const initialLocationState = {
  next: null,
  count: 0,
  previous: null,
  isLoading: false,
  results: [],
};

const LocationInputs = ({ dynamicTab }: ITabProps) => {
  const { t } = useTranslation();
  const { updateValue, fieldValues, fieldErrors } = useModulesForm();
  const firstRender = useRef(true);
  const abortController = useRef<AbortController>(new AbortController());
  const [locationInputs, setLocationInputs] = useState<LocationInputsState>({
    state: initialLocationState,
    city: initialLocationState,
  });
  const [selectedState, setSelectedState] = useState<IState | null>(null);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const debouncedCitySearchQuery = useDebounce(citySearchQuery, 500);

  const statesInput = locationInputs.state;
  const citiesInput = locationInputs.city;

  const updateCities = (city: Partial<PaginationWithLoading<ICity>>) => {
    setLocationInputs((prev) => ({ ...prev, city: { ...prev.city, ...city } }));
  };
  const updateStates = (state: Partial<PaginationWithLoading<IState>>) => {
    setLocationInputs((prev) => ({
      ...prev,
      state: { ...prev.state, ...state },
    }));
  };

  const handleOpenStates = async () => {
    if (statesInput.isLoading || statesInput.results.length > 0) return;

    updateStates({ isLoading: true });
    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<IState>>('/api/states/');
      return data;
    }).finally(() => updateStates({ isLoading: false }));

    if (error) {
      Toast('error', error.message);
      return;
    }
    updateStates({ ...response });
    response.results.forEach((state) => {
      if (ufField && state.name === fieldValues[ufField.id]) {
        setSelectedState(state);
      }
    });
  };

  const handleOpenCities = async () => {
    if (citiesInput.results.length > 0) {
      return;
    }
    abortController.current.abort();
    abortController.current = new AbortController();
    const signal = abortController.current.signal;

    updateCities({ isLoading: true });
    const [response, error] = await handleErrorAsync(async () => {
      const url = `/api/cities/?state__id=${selectedState?.id}`;
      const { data } = await api.get<IApiPagination<ICity>>(url, { signal });
      return data;
    }).finally(() => updateCities({ isLoading: false }));

    if (signal.aborted) return;

    if (error) {
      Toast('error', error.message);
      return;
    }
    updateCities({ ...response });
  };

  const handleScrollCities = async (event: UIEvent<HTMLUListElement>) => {
    if (citiesInput.isLoading || !citiesInput.next) return;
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

    setLocationInputs((prev) => {
      const newLocations = response.results.filter(
        (city) => !prev.city.results.some(({ id }) => id === city.id),
      );
      const results = [...prev.city.results, ...newLocations];
      return { ...prev, city: { ...prev.city, ...response, results } };
    });
    listBoxEl.scrollTo(0, scrollTop);
  };

  const initialLocations = {
    state: { id: 0.1, name: 'Paraná', isFromApi: false },
    city: { id: 0.1, name: 'Curitiba', isFromApi: false },
  };

  const getInitialOption = (
    type: 'uf' | 'city',
    value: string | undefined,
  ): { id: string; name: string; isFromApi: boolean }[] => {
    if (!value) return [];
    if (type === 'uf') {
      const exists = statesInput.results.some((state) => state.name === value);
      if (!exists) {
        return [{ id: `init-uf-${value}`, name: value, isFromApi: false }];
      }
    } else {
      const exists = citiesInput.results.some((city) => city.name === value);
      if (!exists) {
        return [{ id: `init-city-${value}`, name: value, isFromApi: false }];
      }
    }
    return [];
  };

  const ufField = dynamicTab.no_groups_dynamic_fields.find((f) =>
    f.name.toLowerCase().includes('uf'),
  );
  const cityField = dynamicTab.no_groups_dynamic_fields.find(
    (f) => !f.name.toLowerCase().includes('uf'),
  );
  const ufValue = ufField ? (fieldValues[ufField.id] ?? undefined) : undefined;
  const cityValue = cityField
    ? (fieldValues[cityField.id] ?? undefined)
    : undefined;

  const statesList = [
    ...statesInput.results.map((state) => ({ ...state, isFromApi: true })),
    ...getInitialOption('uf', ufValue),
    ...(initialLocations.state ? [initialLocations.state] : []),
  ];

  const citiesList = [
    ...citiesInput.results.map((city) => ({ ...city, isFromApi: true })),
    ...getInitialOption('city', cityValue),
    ...(initialLocations.city ? [initialLocations.city] : []),
  ];

  const isLastCity = (id: number | string) => {
    const last = citiesInput.results[citiesInput.results.length - 1];
    if (!last) return false;
    if (typeof id === 'number' && typeof last.id === 'number') {
      return id === last.id;
    }
    return false;
  };

  const isLocationField = (
    fieldName: string,
    locationType: 'state' | 'city',
  ) => {
    const locationMapping = { state: 'uf', city: 'cidade' };
    return new RegExp(`^${locationMapping[locationType]}`, 'i').test(fieldName);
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

      updateCities({ results: [], isLoading: true });
      const [response, error] = await handleErrorAsync(async () => {
        const params = new URLSearchParams({
          state__id: selectedState?.id.toString() || '',
          ...(debouncedCitySearchQuery && { name: debouncedCitySearchQuery }),
        });
        const url = `/api/cities/?${params}`;
        const { data } = await api.get<IApiPagination<ICity>>(url, { signal });
        return data;
      }).finally(() => updateCities({ isLoading: false }));

      if (signal.aborted) return;

      if (error) {
        Toast('error', error.message);
        return;
      }

      setLocationInputs((prev) => {
        const newLocations = response.results.filter(
          (city) => !prev.city.results.some(({ id }) => id === city.id),
        );
        const results = [...prev.city.results, ...newLocations];
        return { ...prev, city: { ...prev.city, ...response, results } };
      });
    };

    (async () => await searchCities())();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCitySearchQuery]);

  return (
    <Box
      sx={{
        maxWidth: { xs: '100%', md: 'calc(100% - 20px)' },
        display: 'grid',
        gridTemplateColumns: { xs: '100%', md: '30% 70%' },
        gap: 2,
        mt: 1,
      }}
    >
      {dynamicTab.no_groups_dynamic_fields.map((field) => {
        const isUFLocation = isLocationField(field.name, 'state');
        const isCityLocation = isLocationField(field.name, 'city');

        const selectedUf = isUFLocation
          ? statesList.find((state) => state.name === fieldValues[field.id]) ||
            null
          : null;

        const selectedCity = isCityLocation
          ? citiesList.find((city) => city.name === fieldValues[field.id]) ||
            null
          : null;

        return (
          (isUFLocation || isCityLocation) && (
            <Autocomplete
              key={field.name}
              disablePortal
              loadingText={<CustomLoading />}
              noOptionsText={t('Nenhum resultado encontrado')}
              options={
                isUFLocation
                  ? statesInput.isLoading
                    ? []
                    : statesList
                  : citiesInput.isLoading
                    ? []
                    : citiesList
              }
              getOptionLabel={({ name }) => name}
              value={isUFLocation ? selectedUf || null : selectedCity || null}
              onChange={(_, newValue) => {
                if (isUFLocation) {
                  updateCities({ results: [] });
                  if (!newValue) {
                    setSelectedState(null);
                    updateValue(field.id, '');
                    return;
                  }
                  const selected =
                    statesInput.results.find(
                      (state) => state.id === newValue.id,
                    ) || null;
                  setSelectedState(selected);
                  updateValue(field.id, selected ? selected.name : '');
                  cityField && updateValue(cityField.id, '');
                } else {
                  if (!newValue) {
                    updateValue(field.id, '');
                    return;
                  }
                  const selected =
                    citiesInput.results.find(
                      (city) => city.id === newValue.id,
                    ) || null;
                  updateValue(field.id, selected ? selected.name : '');
                }
              }}
              onInputChange={
                isCityLocation
                  ? (_, value, reason) => {
                      if (reason === 'reset') return;
                      setCitySearchQuery(value);
                    }
                  : undefined
              }
              onOpen={isUFLocation ? handleOpenStates : handleOpenCities}
              renderInput={(p) => (
                <TextField
                  {...p}
                  label={field.name}
                  variant="standard"
                  error={Boolean(fieldErrors?.[field.id])}
                  helperText={fieldErrors?.[field.id] || ' '}
                />
              )}
              disabled={isCityLocation ? !selectedState?.id : false}
              autoHighlight
              fullWidth
              loading={
                isUFLocation ? statesInput.isLoading : citiesInput.isLoading
              }
              slotProps={{
                popper: { sx: { ...paperShadow } },
                ...(isCityLocation && {
                  listbox: { role: 'list-box', onScroll: handleScrollCities },
                }),
              }}
              renderOption={(props, { id, name, isFromApi }) =>
                isUFLocation
                  ? isFromApi && (
                      <li {...props} key={id}>
                        {name}
                      </li>
                    )
                  : isFromApi && (
                      <Fragment key={id}>
                        <li {...props} key={id}>
                          {name}
                        </li>
                        {isLastCity(id) && citiesInput.next && (
                          <CustomLoading />
                        )}
                      </Fragment>
                    )
              }
            />
          )
        );
      })}
    </Box>
  );
};

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center" my={1}>
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default LocationInputs;
