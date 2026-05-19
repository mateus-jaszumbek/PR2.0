'use client';

import { MouseEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';
import { useRouter } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import GridSkeleton from '@/components/GridSkeleton';
import AnalysisCustomers from '@/components/Modals/Customers/AnalysisCustomers';
import FilterCustomers from '@/components/Modals/Customers/FilterCustomers';
import ModalDefault from '@/components/Modals/ModalDefault';
import { ModuleCard } from '@/components/Module/List/Card';
import SearchModule from '@/components/Module/List/Search';
import useModuleList from '@/components/Module/List/useModuleList';
import PaginationComponent from '@/components/Pagination';
import { useAuth } from '@/contexts/AuthContext';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import attention from '@/images/attention.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { CustomerListItem } from '@/types/api/customers';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { cpfMask } from '@/utils/masks';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import {
  Add,
  FilterList,
  AssessmentOutlined,
  DeleteForeverTwoTone,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Fab,
  IconButton,
  Tooltip,
  Typography,
  TypographyProps,
  useMediaQuery,
} from '@mui/material';

const CustomerPage = () => {
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const { user } = useAuth();
  const router = useRouter();
  const {
    modules,
    currentPage,
    isLoading,
    filters,
    fetchModuleList,
    refreshAfterDelete,
  } = useModuleList<CustomerListItem>('customers');

  const [openTooltipAddCustomers, setOpenTooltipAddCustomers] = useState(false);
  const [openFilterModal, setOpenFilterModal] = useState(false);
  const [isOpenAnalysisCustomersModal, setIsOpenAnalysisCustomersModal] =
    useState(false);
  const [nameCustomerSelected, setNameCustomerSelected] = useState('');
  const [cpfSelectedCustomer, setCpfSelectedCustomer] = useState('');
  const [idSelectedCustomer, setIdSelectedCustomer] = useState(0);
  const [isOpenDeleteCustomer, setIsOpenDeleteCustomer] = useState(false);
  const [customerRows, setCustomerRows] = useState<CustomerListItem[]>(
    modules.results,
  );

  const [dynamicFields] = useFirstDataFetch<DynamicFieldOption[]>({
    url: `/api/dynamic_fields/?module=customers`,
  });

  const dynamicFieldsOptions = dynamicFields?.filter((field) => {
    return field.is_list_display && field.is_active;
  });

  const fullPermissions = !!user && hasFullPermissions(user);
  const canAddCustomer =
    fullPermissions || !!(user && hasPermission(user, 'add_customer'));
  const canViewCustomers =
    fullPermissions || !!(user && hasPermission(user, 'view_customer'));

  const getFieldValue = (fieldName: string, module: CustomerListItem) => {
    const field = module.dynamic_values.find((dv) => {
      if (typeof dv.field === 'object') {
        return dv.field.name === fieldName;
      }
      return false;
    });
    return field ? field.value || '' : '';
  };

  const isFieldActive = (fieldName: string) => {
    const field = dynamicFieldsOptions?.find(({ name }) => name === fieldName);
    return field && field.is_active && field.is_list_display;
  };

  const customerParsedModule = customerRows.map((module) => ({
    id: module.id,
    cpf: getFieldValue('CPF', module),
    name: getFieldValue('Nome completo', module),
    email: getFieldValue('E-mail', module),
    ...(isFieldActive('Bairro') && {
      neighborhood: getFieldValue('Bairro', module),
    }),
    ...(isFieldActive('Cidade') && {
      city: getFieldValue('Cidade', module),
    }),
    customer_analysis: module.id,
    customer_delete: module.id,
  }));

  const handleOpenAnalysisCustomersModal = (customerId: number) => {
    const canViewAnalysis = user && hasPermission(user, 'view_analysis');

    if (!fullPermissions && !canViewAnalysis) {
      Toast('error', t('Você não tem permissão para ver análises de clientes'));
      return;
    }

    const customer = modules.results.find(({ id }) => id === customerId);
    if (!customer) return;

    setNameCustomerSelected(getFieldValue('Nome completo', customer));
    setCpfSelectedCustomer(getFieldValue('CPF', customer));
    setIdSelectedCustomer(customer?.id);
    setIsOpenAnalysisCustomersModal(true);
  };

  const handleOpenDelete = (customerId: number) => {
    const canDeleteCustomer = !!user && hasPermission(user, 'delete_customer');
    if (!fullPermissions && !canDeleteCustomer) {
      Toast('error', t('Você não tem permissão para deletar clientes'));
      return;
    }

    const customer = modules.results.find(({ id }) => id === customerId);
    if (!customer) return;

    setNameCustomerSelected(getFieldValue('Nome completo', customer));
    setIdSelectedCustomer(customer.id);
    setIsOpenDeleteCustomer(true);
  };

  const handleCustomerDelete = async () => {
    const customer = modules.results.find((c) => c.id === idSelectedCustomer);
    if (!customer) return;

    const { analysis_count, contract_count } = customer;

    if (analysis_count > 0 || contract_count > 0) {
      const message =
        analysis_count > 0
          ? t(
              'Não é possível excluir um cliente que possui análises vinculadas.',
            )
          : t(
              'Não é possível excluir um cliente que possui contratos vinculados.',
            );

      Toast('error', message);
      setIsOpenDeleteCustomer(false);
      setNameCustomerSelected('');
      setIdSelectedCustomer(0);
      return;
    }

    const [_, error] = await handleErrorAsync(async () => {
      await api.delete(`/api/customers/${idSelectedCustomer}/`);
    });
    if (error) {
      Toast('error', error.message);
      setIsOpenDeleteCustomer(false);
      setNameCustomerSelected('');
      setIdSelectedCustomer(0);
      return;
    }

    let wasLastItemOnPage = false;
    setCustomerRows((prev: CustomerListItem[]) => {
      const updated = prev.filter(
        (item: CustomerListItem) => item.id !== idSelectedCustomer,
      );
      wasLastItemOnPage = updated.length === 0;
      return updated;
    });

    refreshAfterDelete(wasLastItemOnPage);

    setIsOpenDeleteCustomer(false);
    setNameCustomerSelected('');
    setIdSelectedCustomer(0);
    Toast('success', t('Cliente excluído com sucesso!'));
  };

  const handleClickCustomer = (row: { id: number | string }) => {
    if (!fullPermissions && !(user && hasPermission(user, 'change_customer'))) {
      Toast('error', t('Você não tem permissão para editar clientes'));
      return;
    }
    router.push(`${ROUTES.customers.edit}/?id=${Number(row.id)}`);
  };

  const stopPropagationAndExecute = (callback: () => void) => {
    return (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      callback();
    };
  };

  const customerColumnSettings: ColumnSettings<
    (typeof customerParsedModule)[0]
  > = {
    name: {
      label: t('Nome completo'),
      customRender: (value) => {
        const name = value.charAt(0).toUpperCase() + value.slice(1);
        return <DefaultTypography>{name}</DefaultTypography>;
      },
      cell: { sx: { maxWidth: '200px' } },
    },
    cpf: {
      label: t('CPF'),
      customRender: (value) => {
        return <DefaultTypography>{cpfMask(value)}</DefaultTypography>;
      },
      cell: { sx: { width: '150px' } },
    },
    email: {
      label: t('E-mail'),
      customRender: (value) => {
        return <DefaultTypography>{value}</DefaultTypography>;
      },
      cell: { sx: { maxWidth: '200px' } },
    },
    neighborhood: {
      label: t('Bairro'),
      customRender: (value) => {
        return <DefaultTypography>{value}</DefaultTypography>;
      },
      cell: { sx: { maxWidth: '150px' } },
    },
    city: {
      label: t('Cidade'),
      customRender: (value) => {
        return <DefaultTypography>{value}</DefaultTypography>;
      },
      cell: { sx: { maxWidth: '150px' } },
    },
    customer_analysis: {
      label: t('Análise'),
      isFixed: true,
      customRender: (customerId) => (
        <IconButton
          color="primary"
          onClick={stopPropagationAndExecute(() =>
            handleOpenAnalysisCustomersModal(customerId),
          )}
        >
          <AssessmentOutlined />
        </IconButton>
      ),
      cell: { sx: { width: '75px' } },
    },
    customer_delete: {
      label: t('Deletar'),
      isFixed: true,
      customRender: (customerId) => (
        <IconButton
          onClick={stopPropagationAndExecute(() =>
            handleOpenDelete(customerId),
          )}
        >
          <DeleteForeverTwoTone />
        </IconButton>
      ),
      cell: { sx: { width: '75px' } },
    },
  };

  const hasResults = modules.results.length > 0;
  const countFiltersExceptPage = Object.keys(filters).filter(
    (k) => k !== 'page',
  ).length;

  const emptyMessage = !canViewCustomers
    ? t('Você não tem autorização para visualizar a lista de clientes')
    : countFiltersExceptPage > 0
      ? t('Nenhuma cliente foi encontrado')
      : t('Ainda não existem clientes cadastrados');

  useEffect(() => {
    setCustomerRows(modules.results);
  }, [modules.results]);

  return (
    <Box
      sx={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Box
        display="flex"
        flexDirection={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems="center"
        gap={{ xs: 2, md: 1 }}
      >
        <Box width={{ xs: '100%', md: 'auto' }}>
          <BreadCrumbsHeader title={t('Clientes')} />
        </Box>

        <Box
          sx={{
            display: 'flex',
            height: '48px',
            gap: { xs: 5, md: 3 },
            justifyContent: 'flex-end',
            alignSelf: 'flex-end',
            width: { xs: '100%', md: 'auto' },
          }}
        >
          <SearchModule
            search={filters.search || ''}
            placeholder={t('Pesquisar cliente')}
            onSearchModule={async (search) => {
              await fetchModuleList(
                { search },
                { messageEmpty: t('Nenhum cliente encontrado') },
              );
            }}
          />

          <Button
            variant={mdUp ? 'outlined' : 'text'}
            startIcon={<FilterList />}
            onClick={() => setOpenFilterModal(true)}
          >
            {t('Filtros')}
          </Button>

          {mdUp && (
            <Tooltip
              title={t(
                'Você não tem autorização para adicionar um novo cliente',
              )}
              disableHoverListener={
                !(
                  !(user && hasFullPermissions(user)) &&
                  !(user && hasPermission(user, 'add_customer'))
                )
              }
              placement={!mdUp ? 'bottom' : 'right'}
              leaveTouchDelay={4000}
              open={openTooltipAddCustomers}
              onOpen={() => setOpenTooltipAddCustomers(true)}
              onClose={() => setOpenTooltipAddCustomers(false)}
              slotProps={
                !mdUp
                  ? {
                      popper: {
                        modifiers: [
                          {
                            name: 'offset',
                            options: { offset: [60, -50] },
                          },
                        ],
                      },
                    }
                  : undefined
              }
            >
              <Box
                sx={{ width: 'fit-content', flexGrow: 1 }}
                onClick={() => {
                  if (!mdUp) {
                    setOpenTooltipAddCustomers((prev) => !prev);
                  }
                }}
              >
                <Button
                  sx={{ height: '100%' }}
                  variant="contained"
                  LinkComponent={NextLink}
                  href={ROUTES.customers.new}
                  startIcon={<Add />}
                  disabled={
                    (!user || !hasFullPermissions(user)) &&
                    (!user || !hasPermission(user, 'add_customer'))
                  }
                >
                  {t('Novo cliente')}
                </Button>
              </Box>
            </Tooltip>
          )}
        </Box>
      </Box>

      {isLoading && <GridSkeleton />}

      {!isLoading && (
        <>
          {!hasResults && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {emptyMessage}
            </Typography>
          )}

          {hasResults && (
            <>
              <Box
                sx={{
                  flexGrow: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 2,
                  mt: { xs: 2, md: 0.5 },
                }}
              >
                {!mdUp ? (
                  <Box
                    width="100%"
                    display="flex"
                    flexDirection="column"
                    gap={2}
                  >
                    {modules.results.map((module: CustomerListItem) => (
                      <ModuleCard
                        key={module.id}
                        module={module}
                        moduleType="customer"
                        onClickCard={handleClickCustomer}
                        onOpenAnalysis={({ id }) =>
                          handleOpenAnalysisCustomersModal(id)
                        }
                        onOpenDelete={({ id }) => handleOpenDelete(id)}
                      />
                    ))}
                  </Box>
                ) : (
                  <CustomDataGrid
                    data={customerParsedModule}
                    columnsSettings={customerColumnSettings}
                    onClickRow={handleClickCustomer}
                    showColumnsFilter
                    gridId="customer"
                  />
                )}
                <PaginationComponent
                  module="customers"
                  fetchModuleList={fetchModuleList}
                  count={currentPage}
                  filters={filters}
                  modules={modules}
                />
              </Box>

              {!mdUp && (
                <Box
                  sx={{ position: 'fixed', zIndex: 5, bottom: 32, right: 32 }}
                >
                  <Fab
                    LinkComponent={NextLink}
                    href={ROUTES.customers.new}
                    size="large"
                    color="primary"
                    disabled={!fullPermissions && !canAddCustomer}
                  >
                    <Add />
                  </Fab>
                </Box>
              )}
            </>
          )}
        </>
      )}

      <FilterCustomers
        open={openFilterModal}
        handleClose={() => setOpenFilterModal(false)}
        dynamicFieldsOptions={dynamicFieldsOptions || []}
        onFilterApply={async (appliedFilters) => {
          const { hasResults } = await fetchModuleList(
            { ...appliedFilters, page: '1', search: '' },
            { messageEmpty: t('Nenhum cliente encontrado') },
          );
          if (hasResults) setOpenFilterModal(false);
        }}
        currentFilters={filters}
      />

      <AnalysisCustomers
        open={isOpenAnalysisCustomersModal}
        onClose={() => {
          setIsOpenAnalysisCustomersModal(false);
          setNameCustomerSelected('');
          setIdSelectedCustomer(0);
          setCpfSelectedCustomer('');
        }}
        nameCustomer={nameCustomerSelected}
        cpfCustomer={cpfSelectedCustomer}
        idCustomer={idSelectedCustomer}
      />
      <ModalDefault
        isOpen={isOpenDeleteCustomer}
        onClose={() => setIsOpenDeleteCustomer(false)}
        src={attention}
        primaryButtonProps={{ onClick: handleCustomerDelete }}
        secondaryButtonProps={{ onClick: () => setIsOpenDeleteCustomer(false) }}
        title={t('Você realmente deseja excluir o cliente {{name}}?', {
          name: nameCustomerSelected,
        })}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </Box>
  );
};

function DefaultTypography(props: TypographyProps) {
  return (
    <Typography
      variant="body2"
      sx={{
        width: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        ...props.sx,
      }}
      {...props}
    />
  );
}

export default CustomerPage;
