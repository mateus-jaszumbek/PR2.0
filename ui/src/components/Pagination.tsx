import { useTranslation } from 'react-i18next';

import { Box, Pagination, Typography, useMediaQuery } from '@mui/material';

interface PaginationComponentProps {
  module: 'contracts' | 'analysis' | 'customers';
  fetchModuleList: ({
    page,
  }: {
    page: string;
  }) => Promise<{ hasResults: boolean }>;
  count: number;
  filters: Record<string, string>;
  modules: { count: number; results: unknown[] };
}

export default function PaginationComponent({
  module,
  fetchModuleList,
  count = 0,
  filters = {},
  modules = { count: 0, results: [] },
}: PaginationComponentProps) {
  const { t } = useTranslation();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const moduleTranslated =
    module === 'analysis'
      ? 'Análises'
      : module === 'contracts'
        ? 'Contratos'
        : 'Clientes';

  return (
    <Box
      sx={{ pb: { xs: '20px', md: 0 } }}
      display="flex"
      flexDirection="column"
      alignItems="center"
      gap={2}
    >
      <Pagination
        count={count}
        page={Number(filters.page || 1)}
        onChange={async (_, page) => {
          await fetchModuleList({ page: String(page) });
        }}
        color="primary"
        siblingCount={1}
        size={mdUp ? 'medium' : 'small'}
      />
      <Typography>
        {t('Total de {{ moduleTranslated }}: {{count}}', {
          moduleTranslated,
          count: modules.count,
        })}
      </Typography>
    </Box>
  );
}
