import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import MissingLastStageOverlay from '@/components/Dashboard/MissingLastStageOverlay';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useDownloadAsImage } from '@/hooks/useDownloadAsImage';
import { IGroup, IMetrics } from '@/types/api/metrics';
import {
  DownloadOutlined,
  InsertDriveFileOutlined,
  PendingOutlined,
  VerifiedOutlined,
} from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  Divider,
  Typography,
  useMediaQuery,
} from '@mui/material';

const SummaryCard = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { metrics: _metrics, isLoading, module } = useDashboardMetrics();
  const { download, ref } = useDownloadAsImage({ width: '990px' });
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const hasLastStage = !!user?.membership.company[`last_${module}_stage`];

  const metrics = useMemo(() => {
    if (hasLastStage) return _metrics;

    const fakeGroups = [
      { stages: [{ total_count: 25, within_deadline_count: 3 }] },
      { stages: [{ total_count: 35, within_deadline_count: 3 }] },
      { stages: [{ total_count: 15, within_deadline_count: 3 }] },
    ] as IGroup[];

    return { groups: fakeGroups, in_last_stage_count: 50 } as IMetrics;
  }, [hasLastStage, _metrics]);

  const total = metrics?.total_count ?? 0;

  const pending =
    (metrics?.total_count ?? 0) - (metrics?.in_last_stage_count ?? 0);

  const finished = metrics?.in_last_stage_count ?? 0;

  const chartName = t('Cartão resumo');

  const handleClickDownload = async () => {
    setIsLoading(true);
    await download({ fileName: chartName }).finally(() => setIsLoading(false));
  };

  const showMissingLastStageOverlay = !isLoading && !hasLastStage;

  return (
    <Box
      border="1px solid #E0E0E0"
      borderRadius={3}
      padding={mdUp ? 3 : 2}
      ref={ref}
      position="relative"
    >
      {showMissingLastStageOverlay && <MissingLastStageOverlay />}

      <Box display="flex" alignItems="center" gap={1}>
        <Typography variant={mdUp ? 'h6' : 'subtitle1'} fontWeight={600}>
          {chartName}
        </Typography>
        <Button
          size="small"
          endIcon={<DownloadOutlined />}
          onClick={handleClickDownload}
          className="hide-on-export"
        >
          {t('Exportar')}
        </Button>
      </Box>

      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <CircularProgress size={48} />
        </Box>
      )}

      {!isLoading && (
        <Box
          display="flex"
          flexDirection={{ xs: 'column', md: 'row' }}
          gap={{ xs: 2, md: 0 }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', md: 'center' }}
        >
          <Box display="flex" alignItems="center" gap={2}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'infoLight.light',
                borderRadius: '50%',
                padding: 2,
              }}
            >
              <InsertDriveFileOutlined
                fontSize="large"
                color="action"
                sx={{ color: 'infoLight.dark' }}
              />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={500}>
                {total}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {module === 'contracts' ? t('Contratos') : t('Análises')}
              </Typography>
            </Box>
          </Box>
          <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
          <Box display="flex" alignItems="center" gap={2}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'warning.light',
                borderRadius: '50%',
                padding: 2,
              }}
            >
              <PendingOutlined
                fontSize="large"
                color="action"
                sx={{ color: 'warning.dark' }}
              />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={500}>
                {pending}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {module === 'contracts'
                  ? t('Contratos pendentes')
                  : t('Análises pendentes')}
              </Typography>
            </Box>
          </Box>
          <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
          <Box display="flex" alignItems="center" gap={2}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'successLight.light',
                borderRadius: '50%',
                padding: 2,
              }}
            >
              <VerifiedOutlined
                fontSize="large"
                color="action"
                sx={{ color: 'successLight.dark' }}
              />
            </Box>
            <Box>
              <Typography variant="subtitle1" fontWeight={500}>
                {finished}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {module === 'contracts'
                  ? t('Contratos finalizados')
                  : t('Análises finalizadas')}
              </Typography>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default memo(SummaryCard);
