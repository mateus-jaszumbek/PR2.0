'use client';

import { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { getTotalFromStage } from '@/components/Dashboard';
import { BAR_COLORS } from '@/components/Dashboard/Charts/GroupsStageChart';
import { getWorkflowLabel } from '@/components/Module/List';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useDownloadAsImage } from '@/hooks/useDownloadAsImage';
import { formatMicroCurrency } from '@/utils';
import { ArrowBack, DownloadOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Typography,
  useMediaQuery,
} from '@mui/material';
import {
  BarChart,
  BarSeries,
  ChartsAxisData,
  ChartsGrid,
  ChartsText,
  ChartsTextProps,
  useYAxis,
} from '@mui/x-charts';

import { measureSvgText } from './GroupsDeadlineChart';

type BarChartData = {
  id: number;
  label: string;
  outstanding_balance_micros: number;
  type: 'group' | 'stage';
};

const OutstandingBalanceChart = () => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { download, ref } = useDownloadAsImage({ width: '990px' });
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [activeGroup, setActiveGroup] = useState<BarChartData | null>(null);

  const { metrics, isLoading } = useDashboardMetrics({
    onChangeModule: () => setActiveGroup(null),
  });

  const sx = {
    width: '100%',
    minHeight: '451px',
    backgroundColor: 'background.paper',
    border: '1px solid #0000001A',
    borderRadius: 2,
    p: { xs: 2, md: 3 },
    position: 'relative',
    pb: { xs: 10, md: 3 },
  };

  const handleClickDownload = async () => {
    setIsLoading(true);
    await download({ fileName: t('Saldo de contas a receber') }).finally(() =>
      setIsLoading(false),
    );
  };

  const dataset = useMemo<BarChartData[]>(() => {
    const groups = metrics?.groups;

    let _dataset: BarChartData[] | undefined;

    if (activeGroup) {
      const currentGroup = groups?.find((g) => g.id === activeGroup.id);
      if (!currentGroup) return [];

      _dataset = currentGroup.stages.map((stage) => ({
        id: stage.id,
        type: 'stage' as const,
        outstanding_balance_micros: stage.outstanding_balance_micros,
        label: `${currentGroup.position}.${getWorkflowLabel(stage)}`,
      }));
    } else {
      _dataset = groups?.map(({ id, stages, ...group }) => ({
        id: id,
        type: 'group' as const,
        outstanding_balance_micros: getTotalFromStage(
          stages,
          'outstanding_balance_micros',
        ),
        label: `${getWorkflowLabel(group)} (${getTotalFromStage(
          stages,
          'total_count',
        )})`,
      }));
    }

    return (_dataset ?? []).sort(sortByOutstandingBalance);
  }, [metrics, activeGroup]);

  const isGroupFocused = Boolean(activeGroup);

  const typographyProps = useMemo(
    () => ({
      variant: mdUp ? ('h6' as const) : ('subtitle1' as const),
      fontWeight: 600,
      sx: { overflow: 'hidden', textOverflow: 'ellipsis' },
    }),
    [mdUp],
  );

  return (
    <Box display="flex" flexDirection="column" gap={1} sx={{ ...sx }} ref={ref}>
      <Box display="flex" alignItems="center" gap={2} width="100%">
        {isGroupFocused && (
          <IconButton onClick={() => setActiveGroup(null)}>
            <ArrowBack fontSize="small" color="primary" />
          </IconButton>
        )}

        <Typography {...typographyProps}>
          {`${t('Saldo de contas a receber')}`} {' x '}
          {!isGroupFocused && t('Grupo')}
          <Typography {...typographyProps} component="span" noWrap>
            {isGroupFocused &&
              t('Grupo: {{name}}', { name: activeGroup!.label })}
          </Typography>
        </Typography>

        <Button
          onClick={handleClickDownload}
          className="hide-on-export"
          size="small"
          endIcon={<DownloadOutlined />}
          sx={({ breakpoints: { down } }) => ({
            [down('md')]: { position: 'absolute', bottom: 16, right: 16 },
          })}
        >
          {t('Exportar')}
        </Button>
      </Box>

      <Typography variant="caption" color="text.secondary">
        {t(
          'Exibe a distribuição dos registros por grupo. Clique nas colunas para visualizar as etapas.',
        )}
      </Typography>

      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <CircularProgress size={64} />
        </Box>
      )}

      {!isLoading && (
        <CustomLineChart dataset={dataset} onItemClick={setActiveGroup} />
      )}
    </Box>
  );
};

type CustomLineChartProps = {
  dataset: BarChartData[];
  onItemClick: (data: BarChartData) => void;
};

function CustomLineChart({ dataset, onItemClick }: CustomLineChartProps) {
  const { user } = useAuth();
  const { t } = useTranslation();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  const valueFormatter = (v: number | null) => {
    return formatMicroCurrency(v ?? 0, user?.language_preference);
  };

  const handleClick = (_: MouseEvent, item: ChartsAxisData | null) => {
    if (!item) return;
    const { type, outstanding_balance_micros } = dataset[item.dataIndex] ?? {};
    if (type !== 'group' || !outstanding_balance_micros) return;

    onItemClick(dataset[item.dataIndex]);
  };

  const maxLimit: number | undefined = dataset[0]?.outstanding_balance_micros;

  const calculatedMaxHeight = Math.max(400, dataset.length * 55);
  const yAxisWidth = mdUp ? 165 : smUp ? 150 : 90;

  const hasAnyData = dataset.some(
    (data) => data.outstanding_balance_micros > 0,
  );

  const series: BarSeries[] = hasAnyData
    ? [{ dataKey: 'outstanding_balance_micros', valueFormatter }]
    : [];

  return (
    <BarChart
      height={calculatedMaxHeight}
      dataset={dataset}
      onAxisClick={handleClick}
      margin={{ left: smUp ? 0 : 20, right: 0 }}
      series={series}
      xAxis={[
        {
          max: maxLimit,
          scaleType: 'linear',
          tickNumber: 7,
          tickLabelPlacement: 'tick',
          valueFormatter,
        },
      ]}
      yAxis={[
        {
          dataKey: 'label',
          scaleType: 'band',
          categoryGapRatio: 0.4,
          colorMap: { type: 'ordinal', colors: BAR_COLORS },
          width: yAxisWidth,
          disableTicks: true,
        },
      ]}
      sx={{
        '& .MuiBarElement-root': {
          cursor: dataset[0]?.type === 'group' ? 'pointer' : 'default',
          paintOrder: 'fill',
        },
        '& .MuiChartsGrid-line': { strokeDasharray: '2 3', opacity: 0.7 },
      }}
      layout="horizontal"
      localeText={{
        loading: t('Carregando os dados...'),
        noData: t('Sem dados para exibir'),
      }}
      slots={{
        axisTickLabel: (p) => <CustomAxisTickLabel {...p} dataset={dataset} />,
      }}
    >
      <ChartsGrid vertical />
    </BarChart>
  );
}

type CustomAxisTickLabelProps = ChartsTextProps & {
  dataset: BarChartData[];
};

function CustomAxisTickLabel(props: CustomAxisTickLabelProps) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { width } = useYAxis();

  const { x, y, text, dataset, ownerState: _, ...restProps } = props;

  const transform = restProps.style?.angle
    ? `rotate(${restProps.style.angle}, ${x}, ${y})`
    : undefined;

  const data = useMemo(() => {
    const textWithoutEllipsis = text.normalize('NFKC').replace('...', '');
    return dataset.find((g) => g.label.startsWith(textWithoutEllipsis)) ?? null;
  }, [text, dataset]);

  const value = data?.outstanding_balance_micros ?? 0;

  const outstandingText = useMemo(() => {
    const amount = formatMicroCurrency(value, user?.language_preference);
    return truncateSvgText(t('Saldo devedor: {{amount}}', { amount }), width);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, width]);

  const isXAxis = x === 0;

  if (isXAxis) {
    return <ChartsText {...props} transform={transform} />;
  }

  return (
    <g>
      <text {...restProps} y={Number(y) - 7} x={x} transform={transform}>
        {text}
      </text>
      <text {...restProps} y={Number(y) + 7} x={x} transform={transform}>
        {outstandingText}
      </text>
    </g>
  );
}

function sortByOutstandingBalance<
  T extends { outstanding_balance_micros: number },
>(a: T, b: T) {
  return b.outstanding_balance_micros - a.outstanding_balance_micros;
}

function truncateSvgText(text: string, maxWidth: number) {
  const { width } = measureSvgText({ text });

  if (maxWidth > width) return text;

  const ellipsis = '...';

  let left = 0;
  let right = text.length;

  let result = ellipsis;

  while (left <= right) {
    const mid = (left + right) >> 1;
    const candidate = text.slice(0, mid) + ellipsis;
    const { width: w } = measureSvgText({ text: candidate });

    if (w <= maxWidth) {
      result = candidate;
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }

  return result;
}

export default memo(OutstandingBalanceChart);
