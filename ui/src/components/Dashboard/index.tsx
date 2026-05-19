'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import GroupsDeadlineChart from '@/components/Dashboard/Charts/GroupsDeadlineChart';
import GroupsStageChart from '@/components/Dashboard/Charts/GroupsStageChart';
import OutstandingBalanceChart from '@/components/Dashboard/Charts/OutstandingBalanceChart';
import SellersRanking from '@/components/Dashboard/Charts/SellersRanking';
import SummaryCard from '@/components/Dashboard/Charts/SummaryCard';
import DropdownSelect from '@/components/DropdownSelect';
import ChartsFilterModal from '@/components/Modals/Dashboard/ChartFilterModal';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { IStage } from '@/types/api/metrics';
import { FilterList } from '@mui/icons-material';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

const Dashboard = () => {
  const { t } = useTranslation();
  const { setModule, module } = useDashboardMetrics();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [openFilter, setOpenFilter] = useState(false);

  const options = [
    { label: t('Módulo Contratos'), value: 'contracts' as const },
    { label: t('Módulo Análises'), value: 'analysis' as const },
  ];

  return (
    <Box display="flex" flexDirection="column" gap={2}>
      <Typography variant="h6" component="h1">
        {t('Dashboard')}
      </Typography>

      <Box display="flex" justifyContent="space-between">
        <DropdownSelect
          onChange={setModule}
          value={module}
          options={options}
          slotProps={{ button: { sx: { px: 4, width: 'fit-content' } } }}
        />

        <Button
          startIcon={<FilterList />}
          onClick={() => setOpenFilter(true)}
          variant={mdUp ? 'outlined' : 'text'}
        >
          {mdUp && t('Filtros')}
        </Button>
      </Box>

      <Box
        display="flex"
        flexWrap="wrap"
        gap={2}
        sx={{ minHeight: '100%', width: '100%', gap: 2 }}
      >
        <Box
          display="flex"
          flexDirection="column"
          gap={2}
          sx={{ height: '100%', flex: '1 1 750px', minWidth: 0 }}
        >
          <GroupsStageChart />
          <SummaryCard />
          <GroupsDeadlineChart />

          {module === 'contracts' && <OutstandingBalanceChart />}
        </Box>

        <Box sx={{ minWidth: 'min(100%, 420px)', flex: 1 }}>
          <SellersRanking />
        </Box>
      </Box>

      <ChartsFilterModal
        open={openFilter}
        onClose={() => setOpenFilter(false)}
      />
    </Box>
  );
};

type StageLike = Pick<
  IStage,
  'total_count' | 'within_deadline_count' | 'outstanding_balance_micros'
>;

export const getTotalFromStage = <K extends keyof StageLike>(
  stages: StageLike[],
  key: K,
) => {
  return stages.reduce((acc, stage) => acc + stage[key], 0);
};

export default Dashboard;
