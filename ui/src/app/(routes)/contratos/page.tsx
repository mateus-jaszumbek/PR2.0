'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import GridSkeleton from '@/components/GridSkeleton';
import ModulesFilterModal from '@/components/Modals/Module/List/FilterModal';
import ModuleList from '@/components/Module/List';
import SearchModule from '@/components/Module/List/Search';
import useModuleList from '@/components/Module/List/useModuleList';
import PaginationComponent from '@/components/Pagination';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/utils/constants';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import { hasModulePermission } from '@/utils/plans';
import { Add, FilterList } from '@mui/icons-material';
import {
  Box,
  Button,
  Fab,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';

const ContractsPage = () => {
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const { user } = useAuth();
  const { modules, currentPage, isLoading, fetchModuleList, filters } =
    useModuleList('contracts');

  const [openTooltipAddContracts, setOpenTooltipAddContracts] = useState(false);
  const [openFilterModal, setOpenFilterModal] = useState(false);

  const fullPermissions = user && hasFullPermissions(user);
  const moduleAvailable = hasModulePermission('contract', user);

  const canAddContract =
    fullPermissions ||
    (moduleAvailable && !!(user && hasPermission(user, 'add_contracts')));

  const canViewContracts =
    fullPermissions ||
    (moduleAvailable && !!(user && hasPermission(user, 'view_contracts')));

  const countFiltersExceptPage = Object.keys(filters).filter(
    (k) => k !== 'page',
  ).length;

  const emptyMessage = !canViewContracts
    ? t('Você não tem autorização para visualizar a lista de contratos')
    : countFiltersExceptPage > 0
      ? t('Nenhuma contrato foi encontrado')
      : t('Ainda não existem contratos cadastrados');

  const hasResults = modules.results.length > 0;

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
          <BreadCrumbsHeader title={t('Contratos')} />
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
            placeholder={t('Pesquisar contrato')}
            onSearchModule={async (search) => {
              await fetchModuleList(
                { search },
                { messageEmpty: t('Nenhum contrato encontrado') },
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
                'Você não tem autorização para adicionar um novo contrato',
              )}
              disableHoverListener={canAddContract}
              placement={!mdUp ? 'bottom' : 'right'}
              leaveTouchDelay={4000}
              open={openTooltipAddContracts}
              onOpen={() => setOpenTooltipAddContracts(true)}
              onClose={() => setOpenTooltipAddContracts(false)}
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
                    setOpenTooltipAddContracts((prev) => !prev);
                  }
                }}
              >
                <Button
                  sx={{ height: '100%' }}
                  variant="contained"
                  LinkComponent={NextLink}
                  href={ROUTES.contracts.new}
                  startIcon={<Add />}
                  disabled={!canAddContract}
                >
                  {t('Novo contrato')}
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
                <ModuleList list={modules.results} moduleType="contracts" />
                <PaginationComponent
                  module="contracts"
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
                    href={ROUTES.contracts.new}
                    size="large"
                    color="primary"
                    disabled={!canAddContract}
                  >
                    <Add />
                  </Fab>
                </Box>
              )}
            </>
          )}
        </>
      )}

      <ModulesFilterModal
        filters={filters}
        open={openFilterModal}
        onClose={() => setOpenFilterModal(false)}
        moduleType="contracts"
        onSubmit={async (values) => {
          const { hasResults } = await fetchModuleList(
            { ...values, page: '1', search: '' },
            { messageEmpty: t('Nenhum contrato encontrado') },
          );

          if (hasResults) setOpenFilterModal(false);
        }}
      />
    </Box>
  );
};

export default ContractsPage;
