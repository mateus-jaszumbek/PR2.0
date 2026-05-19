'use client';

import { Fragment, UIEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useModulesForm } from '@/contexts/Module/ModuleForm';
import useDebounce from '@/hooks/useDebounce';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination, PaginationWithLoading } from '@/types/api';
import { ICompanyPartner } from '@/types/api/companyPartners';
import { handleErrorAsync } from '@/utils/handlers';
import { ExpandMore } from '@mui/icons-material';
import {
  Autocomplete,
  Box,
  CircularProgress,
  TextField,
  Typography,
} from '@mui/material';

type PartnerListState = PaginationWithLoading<ICompanyPartner>;

interface IAddCompanyPartnerProps {
  onAddPartner: (partner: ICompanyPartner) => void;
}

const AddModuleCompanyPartner = ({ onAddPartner }: IAddCompanyPartnerProps) => {
  const firstRender = useRef(true);
  const abortController = useRef<AbortController>(new AbortController());
  const { t } = useTranslation();

  const { module } = useModulesForm();

  const [partnersList, setPartnersList] = useState<PartnerListState>({
    count: 0,
    isLoading: false,
    next: null,
    previous: null,
    results: [],
  });

  const [search, setSearch] = useState('');
  const debouncedPartnerSearch = useDebounce(search);

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  const getNoOptionsText = () => {
    const hasPartners = partnersList.results.length > 0;
    if (!hasPartners && search) return t('Nenhum resultado encontrado');
    return (
      <Typography sx={{ fontStyle: 'italic' }}>
        {t('Pesquise por {{key}}', { key: t('Parceiros').toLowerCase() })}
        ...
      </Typography>
    );
  };

  const isLastPartner = (partnerId: number) => {
    return (
      partnerId === partnersList.results[partnersList.results.length - 1]?.id
    );
  };

  const handleScroll = async (event: UIEvent<HTMLUListElement>) => {
    if (partnersList.isLoading || !partnersList.next) return;

    const listBoxEl = event.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = listBoxEl;
    const isBoxBottom = scrollTop >= scrollHeight - clientHeight - 2;
    if (!isBoxBottom) return;

    const [response, error] = await handleErrorAsync(async () => {
      const { data } = await api.get<IApiPagination<ICompanyPartner>>(
        partnersList.next!,
      );
      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    setPartnersList((prev) => {
      const newPartners = response.results.filter(
        (partner) => !prev.results.some(({ id }) => id === partner.id),
      );

      return {
        ...prev,
        ...response,
        results: [...prev.results, ...newPartners],
      };
    });

    listBoxEl.scrollTo(0, scrollTop);
  };

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    (async () => {
      abortController.current.abort();
      abortController.current = new AbortController();
      const signal = abortController.current.signal;

      setPartnersList((prev) => ({ ...prev, isLoading: true }));
      const [response, error] = await handleErrorAsync(
        async () => {
          const params = debouncedPartnerSearch
            ? `?search=${debouncedPartnerSearch}`
            : '';

          const { data } = await api.get<IApiPagination<ICompanyPartner>>(
            `/api/company_partners/${params}`,
            { signal },
          );
          return data;
        },
        {
          biddenMessage: t(
            'Você não tem autorização para visualizar a lista de parceiros',
          ),
        },
      ).finally(() =>
        setPartnersList((prev) => ({ ...prev, isLoading: false })),
      );

      if (signal.aborted) return;

      if (error) {
        Toast('error', error.message);
        return;
      }

      setPartnersList((prev) => ({ ...prev, ...response }));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedPartnerSearch]);

  return (
    <Box
      sx={{
        display: 'grid',
        width: 'calc(100% - 20px)',
        gridTemplateColumns: { xs: '100%', md: '50% 50%' },
        height: '100%',
        gap: 2,
      }}
    >
      <Autocomplete
        options={!partnersList.isLoading ? partnersList.results : []}
        loading={partnersList.isLoading}
        loadingText={<CustomLoading />}
        noOptionsText={getNoOptionsText()}
        getOptionDisabled={(option) =>
          !!module?.company_partners?.some((p) => p.id === option.id)
        }
        getOptionLabel={(option) => option.name}
        popupIcon={<ExpandMore />}
        slotProps={{
          popper: { sx: { ...paperShadow } },
          listbox: { role: 'list-box', onScroll: handleScroll },
        }}
        onChange={(_, value) => {
          if (!value) return;
          onAddPartner(value);
        }}
        onInputChange={(_, value) => {
          setPartnersList((prev) => ({ ...prev, isLoading: true }));
          setSearch(value);
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label={t('Parceiro')}
            placeholder={t('Indefinido(a)')}
            variant="standard"
            slotProps={{ inputLabel: { shrink: true } }}
          />
        )}
        renderOption={(props, { id, name }) => (
          <Fragment key={id}>
            <li {...props} key={id}>
              {name}
            </li>
            {isLastPartner(id) && !!partnersList.next && <CustomLoading />}
          </Fragment>
        )}
      />

      <TextField
        label={t('Parceiro')}
        variant="standard"
        placeholder={t('Indefinido(a)')}
        slotProps={{ inputLabel: { shrink: true } }}
        disabled
      />
    </Box>
  );
};

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center">
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default AddModuleCompanyPartner;
