'use client';

import { SyntheticEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import CustomInputMask from '@/components/CustomInputMask';
import NewCustomerModal from '@/components/Modals/Customers/NewCustomerModal';
import {
  getProponentDisplayInfo,
  ProponentCount,
  StandardInput,
} from '@/components/Module/Form/Tabs/BaseData/Proponents';
import { useAuth } from '@/contexts/AuthContext';
import useDebounce from '@/hooks/useDebounce';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination, PaginationWithLoading } from '@/types/api';
import { Customer, CustomerWithSimpleField } from '@/types/api/customers';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { IModuleCustomer } from '@/types/api/module';
import { inputCpfMask } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { cpfMask } from '@/utils/masks';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import { Add, DeleteOutline } from '@mui/icons-material';
import {
  Autocomplete,
  AutocompleteInputChangeReason,
  Box,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  PaperProps,
  Typography,
} from '@mui/material';

interface IAddProponentProps {
  proponents: IModuleCustomer[];
  onAddProponent: (proponent: Customer) => void;
  onCancel: () => void;
  dynamicFields: DynamicFieldOption[] | null;
  autoFocus?: boolean;
}

const FILTER_NAME_CONSTANTS = {
  full_name: 'Nome completo',
  cpf: 'CPF',
} as const;

function AddProponent(props: IAddProponentProps) {
  const {
    proponents,
    onCancel,
    onAddProponent,
    autoFocus = false,
    dynamicFields,
  } = props;
  const { t } = useTranslation();
  const { user } = useAuth();
  const firstRender = useRef(true);
  const abortController = useRef<AbortController>(new AbortController());
  const [search, setSearch] = useState({ cpf: '', full_name: '' });
  const debouncedCpfSearch = useDebounce(search.cpf, 500);
  const debouncedFullNameSearch = useDebounce(search.full_name, 500);
  const [customerList, setCustomersList] = useState<
    PaginationWithLoading<Customer>
  >({
    count: 0,
    next: null,
    isLoading: false,
    previous: null,
    results: [],
  });
  const [newCostumerModal, setNewCustomerModal] = useState({
    open: false,
    cpf: '',
    full_name: '',
  });

  const updateNewCustomerModal = (
    newCustomerModal: Partial<typeof newCostumerModal>,
  ) => {
    setNewCustomerModal((prev) => ({
      ...prev,
      cpf: '',
      full_name: '',
      ...newCustomerModal,
    }));
  };

  const fullnameDynamicField = dynamicFields?.find(
    ({ name }) => name === FILTER_NAME_CONSTANTS.full_name,
  );
  const cpfDynamicField = dynamicFields?.find(
    ({ name }) => name === FILTER_NAME_CONSTANTS.cpf,
  );

  const updateCustomers = (
    customer: Partial<PaginationWithLoading<Customer>>,
  ) => {
    setCustomersList((prev) => ({ ...prev, ...customer }));
  };

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  const searchCustomers = async (params: Record<string, string>) => {
    abortController.current.abort();
    abortController.current = new AbortController();
    const { signal } = abortController.current;
    updateCustomers({ isLoading: true });

    const [data, error] = await handleErrorAsync(
      async () => {
        const searchParams = new URLSearchParams(params);
        const { data } = await api.get<IApiPagination<Customer>>(
          `/api/customers/?${searchParams}`,
          { signal },
        );
        return data;
      },
      {
        biddenMessage: t(
          'Você não tem autorização para visualizar a lista de clientes',
        ),
      },
    ).finally(() => updateCustomers({ isLoading: false }));

    if (signal.aborted) return;

    if (error) {
      Toast('error', error.message);
      return;
    }
    updateCustomers(data);
  };

  const getNoOptionsText = (key: keyof typeof search) => {
    if (customerList.results.length === 0 && search[key])
      return t('Nenhum resultado encontrado');

    const keyLabel = {
      cpf: t('CPF'),
      full_name: t('Nome completo').toLowerCase(),
    }[key];

    const text = t('Pesquise por {{key}}', { key: keyLabel });
    return <Typography sx={{ fontStyle: 'italic' }}>{text}...</Typography>;
  };

  const handleInputChange = (
    _: SyntheticEvent<Element, Event>,
    value: string,
    reason: AutocompleteInputChangeReason,
    key: keyof typeof search,
  ) => {
    if (reason !== 'input') return;
    if (value) {
      updateCustomers({ isLoading: true });
    } else {
      updateCustomers({ isLoading: false, results: [] });
    }
    setSearch((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectCustomer = (_: unknown, customer: Customer | null) => {
    if (customer) onAddProponent(customer);
  };

  const getOptionDisabled = (customer: Customer) => {
    const isAlreadySelected = proponents.some(
      (proponent) => proponent.id === customer.id,
    );
    return isAlreadySelected;
  };

  const handleCreateNewCustomerSuccess = (
    newCustomer: CustomerWithSimpleField,
  ) => {
    const newCustomerWithDynamicValues = {
      ...newCustomer,
      dynamic_values: newCustomer.dynamic_values.map((dynamicValue) => {
        if (dynamicValue.field === fullnameDynamicField?.id) {
          return { ...dynamicValue, field: fullnameDynamicField };
        }
        if (dynamicValue.field === cpfDynamicField?.id) {
          return { ...dynamicValue, field: cpfDynamicField };
        }

        const field = dynamicFields?.find(
          ({ id }) => id === dynamicValue.field,
        )!;

        return { ...dynamicValue, field };
      }),
    };

    onAddProponent(newCustomerWithDynamicValues);
    updateNewCustomerModal({ open: false });
  };

  const handleClickAddNewCustomer = () => {
    updateNewCustomerModal({ open: true, cpf: search.cpf });

    const fullPermissions = user && hasFullPermissions(user);
    const canAddCustomer = user && hasPermission(user, 'add_customer');

    if (!fullPermissions && !canAddCustomer) {
      Toast('error', t('Você não tem permissão para adicionar clientes'));
    }
  };

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    (async () => {
      if (!debouncedCpfSearch) return updateCustomers({ results: [] });
      if (!cpfDynamicField) return;
      await searchCustomers({
        [cpfDynamicField.id]: debouncedCpfSearch.replace(/\D/gi, ''),
      });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedCpfSearch]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    (async () => {
      if (!debouncedFullNameSearch) return updateCustomers({ results: [] });
      if (!fullnameDynamicField) return;
      const params = { [fullnameDynamicField.id]: debouncedFullNameSearch };
      await searchCustomers(params);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedFullNameSearch]);

  return (
    <Box
      sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      <Box display="flex" justifyContent="space-between" gap={1}>
        <ProponentCount count={proponents.length + 1} />

        {proponents.length > 0 && (
          <IconButton onClick={onCancel}>
            <DeleteOutline />
          </IconButton>
        )}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '100%', md: '30% 70%' },
          maxWidth: { xs: '100%', md: 'calc(100% - 20px)' },
          gap: 2,
        }}
      >
        <Autocomplete
          options={!customerList.isLoading ? customerList.results : []}
          loading={customerList.isLoading}
          getOptionDisabled={getOptionDisabled}
          loadingText={<CustomLoading />}
          noOptionsText={getNoOptionsText('cpf')}
          getOptionLabel={(p) => cpfMask(getProponentDisplayInfo(p, 'CPF'))}
          slotProps={{ popper: { sx: { ...paperShadow } } }}
          onChange={handleSelectCustomer}
          onInputChange={(...p) => handleInputChange(...p, 'cpf')}
          slots={{
            paper: (p) => (
              <CustomPaper
                {...p}
                search={search.cpf}
                onClickAddNewCustomer={handleClickAddNewCustomer}
              />
            ),
          }}
          onClose={() => {
            updateCustomers({ results: [], isLoading: false });
            setSearch((prev) => ({ ...prev, cpf: '' }));
          }}
          renderInput={(p) => (
            <CustomInputMask
              {...p}
              mask={inputCpfMask}
              autoFocus={autoFocus}
              label={t('CPF')}
              variant="standard"
            />
          )}
        />

        <Autocomplete
          options={!customerList.isLoading ? customerList.results : []}
          loading={customerList.isLoading}
          getOptionDisabled={getOptionDisabled}
          loadingText={<CustomLoading />}
          noOptionsText={getNoOptionsText('full_name')}
          isOptionEqualToValue={(customer, value) => customer.id === value.id}
          getOptionLabel={(proponent) =>
            getProponentDisplayInfo(proponent, 'Nome completo')
          }
          renderOption={(props, customer) => {
            return (
              <li {...props} key={customer.id}>
                {getProponentDisplayInfo(customer, 'Nome completo')}
              </li>
            );
          }}
          slotProps={{ popper: { sx: { ...paperShadow } } }}
          slots={{
            paper: (p) => (
              <CustomPaper
                {...p}
                search={search.full_name}
                onClickAddNewCustomer={() =>
                  updateNewCustomerModal({
                    open: true,
                    full_name: search.full_name,
                  })
                }
              />
            ),
          }}
          onChange={handleSelectCustomer}
          onInputChange={(...p) => handleInputChange(...p, 'full_name')}
          onClose={() => {
            updateCustomers({ results: [], isLoading: false });
            setSearch((prev) => ({ ...prev, full_name: '' }));
          }}
          renderInput={(p) => (
            <StandardInput {...p} label={t('Nome completo')} />
          )}
        />
      </Box>

      <NewCustomerModal
        open={newCostumerModal.open}
        onClose={() => updateNewCustomerModal({ open: false })}
        onCreateSuccess={handleCreateNewCustomerSuccess}
        initialDynamicFields={{
          [fullnameDynamicField?.id || '']: newCostumerModal.full_name,
          [cpfDynamicField?.id || '']: newCostumerModal.cpf,
        }}
      />
    </Box>
  );
}

interface ICustomPaperProps extends PaperProps {
  search: string;
  onClickAddNewCustomer?: () => void;
}

function CustomPaper(props: ICustomPaperProps) {
  const { children, search, onClickAddNewCustomer, ...paperProps } = props;
  const { t } = useTranslation();

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.key === 'Enter' || event.key === ' ') && onClickAddNewCustomer) {
      event.preventDefault();
      onClickAddNewCustomer();
    }
  };

  return (
    <Paper {...paperProps}>
      {children}

      <Divider sx={{ width: 'calc(100% - 16px)', m: '0 auto' }} />

      {search && (
        <Box
          role="button"
          tabIndex={0}
          display="flex"
          alignItems="center"
          onClick={onClickAddNewCustomer}
          onMouseDown={(e) => e.preventDefault()}
          onKeyDown={handleKeyDown}
          sx={{
            px: 1,
            py: 2,
            gap: 0.5,
            cursor: 'pointer',
            '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.02)' },
          }}
        >
          <Add sx={{ fontSize: 18 }} />
          <Typography variant="body2">{t('Novo cliente')}:</Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {search}
          </Typography>
        </Box>
      )}
    </Paper>
  );
}

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center">
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default AddProponent;
