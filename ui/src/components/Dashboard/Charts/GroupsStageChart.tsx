import { memo, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useDownloadAsImage } from '@/hooks/useDownloadAsImage';
import { IStage, IGroup } from '@/types/api/metrics';
import { ArrowBack, DownloadOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { BarChart, ChartsGrid } from '@mui/x-charts';
import { useDrawingArea } from '@mui/x-charts/hooks';

type BarItem = { type: string; seriesId: string | number; dataIndex: number };

export const BAR_COLORS = [
  '#1976D2',
  '#43A047',
  '#D84315',
  '#8E24AA',
  '#FB8C00',
  '#5E35B1',
  '#00897B',
  '#FDD835',
  '#6D4C41',
  '#0277BD',
];

function computeYAxisMaxInt(maxValue: number, desiredIntervals = 4): number {
  if (maxValue <= 0) return 1;
  const interval = Math.max(1, Math.ceil(maxValue / desiredIntervals));
  return Math.ceil(maxValue / interval) * interval;
}

const GroupsStageChart = () => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [drilldownIndex, setDrilldownIndex] = useState<number | null>(null);

  const { metrics, isLoading } = useDashboardMetrics({
    onChangeModule: () => setDrilldownIndex(null),
  });

  const { download, ref } = useDownloadAsImage({ width: '990px' });

  const rawGroups = metrics?.groups ?? [];

  const groupNames: string[] = rawGroups.map((group) => group?.name ?? '—');

  const stages =
    drilldownIndex !== null
      ? (rawGroups[drilldownIndex]?.stages ?? null)
      : null;

  const currentLabels: string[] = stages
    ? stages.map((s, i) => `${i + 1}- ${s.name}`)
    : groupNames.map((name, i) => `${i + 1}- ${name}`);

  function getStageCount(stage: IStage): number {
    return stage?.total_count ?? 0;
  }

  function getGroupCount(group: IGroup): number {
    if (Array.isArray(group?.stages)) {
      return group.stages.reduce(
        (acc: number, st: IStage) => acc + getStageCount(st),
        0,
      );
    }
    return 0;
  }

  const currentValues: number[] = stages
    ? stages.map((s) => getStageCount(s))
    : rawGroups.map((g) => getGroupCount(g));

  const hasAnyData = currentValues.some((value) => value > 0);

  const chartSeries = hasAnyData
    ? currentValues.map((value, i) => {
        return {
          data: currentLabels.map((_, idx) => (idx === i ? value : null)),
          color: BAR_COLORS[i % BAR_COLORS.length],
          stack: 'all',
          barLabel: (item: any) =>
            item.value != null && item.value > 0 ? String(item.value) : '',
        };
      })
    : [];

  const maxValue =
    currentValues && currentValues.length
      ? currentValues.reduce((max, val) => (val > max ? val : max), 0)
      : 0;

  const yAxisMax = computeYAxisMaxInt(maxValue, 4);

  const handleItemClick = (
    _event: React.MouseEvent<SVGElement, MouseEvent>,
    barItem: BarItem | null,
  ) => {
    if (!barItem) return;
    setDrilldownIndex((prev) => (prev === null ? barItem.dataIndex : prev));
  };

  const chartName = t('Grupos de registro');

  const handleClickDownload = async () => {
    setIsLoading(true);
    await download({ fileName: chartName }).finally(() => setIsLoading(false));
  };

  return (
    <Box
      border="1px solid #E0E0E0"
      borderRadius={3}
      padding={mdUp ? 3 : 2}
      display="flex"
      flexDirection="column"
      sx={{ position: 'relative', minHeight: '464px', pb: { xs: 10, md: 3 } }}
      ref={ref}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Box display="flex" alignItems="center" gap={2} width="100%">
          {drilldownIndex !== null && (
            <IconButton onClick={() => setDrilldownIndex(null)}>
              <ArrowBack fontSize="small" color="primary" />
            </IconButton>
          )}
          <Box width="100%">
            <Box display="flex" alignItems="center" gap={1}>
              <Typography variant={mdUp ? 'h6' : 'subtitle1'} fontWeight={600}>
                {drilldownIndex === null
                  ? t('Grupos de registro')
                  : t(`Etapas do grupo: ${groupNames[drilldownIndex]}`)}
              </Typography>
              <Button
                sx={(theme) => ({
                  [theme.breakpoints.down('md')]: {
                    position: 'absolute',
                    bottom: 16,
                    right: 16,
                  },
                })}
                size="small"
                endIcon={<DownloadOutlined />}
                className="hide-on-export"
                onClick={handleClickDownload}
              >
                {t('Exportar')}
              </Button>
            </Box>

            <Typography variant="caption" color="textSecondary">
              {t('Visualização de contagem de registros por ')}
              {drilldownIndex === null
                ? t('grupo. Clique nas colunas para visualizar as etapas.')
                : t('etapa')}
            </Typography>
          </Box>
        </Box>
      </Stack>

      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <CircularProgress size={64} />
        </Box>
      )}

      {!isLoading && (
        <Box position="relative" ref={boxRef}>
          <BarChart
            slotProps={{
              tooltip: { trigger: 'none' },
              barLabel: { dy: 0, fontSize: 12, fontWeight: 600 },
            }}
            margin={{ left: -16, bottom: mdUp ? 36 : 80 }}
            highlightedItem={null}
            onHighlightChange={() => {}}
            yAxis={[{ min: 0, max: yAxisMax }]}
            xAxis={[
              {
                scaleType: 'band',
                data: currentLabels,
                tickLabelStyle: { opacity: 0 },
                tickSize: 0,
              },
            ]}
            series={chartSeries}
            onItemClick={handleItemClick}
            onAxisClick={undefined}
            height={350}
            axisHighlight={{ x: 'none', y: 'none' }}
            sx={{
              '& .MuiBarElement-root': {
                cursor: drilldownIndex === null ? 'pointer' : 'default',
                paintOrder: 'fill',
              },
              '& .MuiChartsGrid-line': {
                strokeDasharray: '2 3',
                opacity: 0.7,
              },
            }}
            localeText={{
              loading: t('Carregando os dados...'),
              noData: t('Sem dados para exibir'),
            }}
          >
            <ChartsGrid horizontal />

            {mdUp && currentLabels.length > 0 && (
              <DesktopCategoryLabels
                labels={currentLabels}
                values={currentValues}
                canDrilldown={drilldownIndex === null}
                onSelect={(i) =>
                  setDrilldownIndex((prev) => (prev === null ? i : prev))
                }
              />
            )}

            {!mdUp && currentLabels.length > 0 && (
              <MobileCategoryLabels
                labels={currentLabels}
                values={currentValues}
                canDrilldown={drilldownIndex === null}
                onSelect={(i) =>
                  setDrilldownIndex((prev) => (prev === null ? i : prev))
                }
              />
            )}
          </BarChart>
        </Box>
      )}
    </Box>
  );
};

type CategoryLabelsProps = {
  labels: string[];
  values: number[];
  onSelect: (index: number) => void;
  canDrilldown: boolean;
};

function DesktopCategoryLabels({
  labels,
  values,
  onSelect,
  canDrilldown,
}: CategoryLabelsProps) {
  const { left, top, width, height } = useDrawingArea();
  const segment = width / (labels.length || 1);

  return (
    <g>
      {labels.map((label, i) => {
        const x = left + segment * i + segment / 2;
        const y = top + height + 14;
        const clickable = values[i] > 0 && canDrilldown;
        const maxChars = Math.floor(segment / 7);
        const needsEllipsis = label.length > maxChars;
        const truncated = needsEllipsis
          ? label.slice(0, Math.max(0, maxChars - 3)) + '...'
          : label;
        return (
          <text
            key={label + i}
            x={x}
            y={y}
            textAnchor="middle"
            fontSize={12}
            fontWeight={500}
            fill="#666"
            onClick={clickable ? () => onSelect(i) : undefined}
          >
            {truncated}
            <title>{label}</title>
          </text>
        );
      })}
    </g>
  );
}

function MobileCategoryLabels({
  labels,
  values,
  onSelect,
  canDrilldown,
}: CategoryLabelsProps) {
  const { left, top, width, height } = useDrawingArea();
  const segment = width / (labels.length || 1);
  const baseline = top + height + 14;
  function truncateLabel(text: string, maxChars = 14) {
    if (text.length > maxChars) {
      return text.slice(0, Math.max(0, maxChars - 3)) + '...';
    }
    return text;
  }

  const [tooltip, setTooltip] = useState<{
    open: boolean;
    text: string;
    x: number;
    y: number;
  } | null>(null);

  const handleLabelClick = (
    label: string,
    event: React.MouseEvent<SVGGElement, MouseEvent>,
    _cx?: number,
    _baseline?: number,
  ) => {
    event.stopPropagation();
    setTooltip({
      open: true,
      text: label,
      x: (width + 100) / 2,
      y: top + 130,
    });
  };

  const handleTooltipClose = () =>
    setTooltip((prev) => (prev ? { ...prev, open: false } : null));

  useEffect(() => {
    if (!tooltip?.open) return;
    const onGlobalClick = () => {
      setTooltip((prev) => (prev ? { ...prev, open: false } : null));
    };
    window.addEventListener('click', onGlobalClick);
    return () => window.removeEventListener('click', onGlobalClick);
  }, [tooltip?.open]);

  return (
    <>
      <g>
        {labels.map((label, i) => {
          const cx = left + segment * i + segment / 2;
          const clickable = values[i] > 0 && canDrilldown;
          const truncated = truncateLabel(label, 14);
          const isTruncated = truncated !== label;
          return (
            <g
              key={label + i}
              transform={`translate(${cx}, ${baseline}) rotate(90)`}
              onClick={(e) => {
                if (isTruncated) {
                  handleLabelClick(label, e, cx, baseline);
                } else if (clickable) {
                  onSelect(i);
                }
              }}
              style={{
                cursor: isTruncated || clickable ? 'pointer' : 'default',
              }}
            >
              <text
                x={0}
                y={0}
                textAnchor="start"
                fontSize={12}
                fontWeight={500}
                fill="#666"
                style={{
                  maxWidth: 80,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {truncated}
                <title>{label}</title>
              </text>
            </g>
          );
        })}
      </g>
      {tooltip?.open && (
        <foreignObject
          x={tooltip.x - 100}
          y={tooltip.y}
          width={200}
          height={height}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(0,0,0,0.85)',
              color: '#fff',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 14,
              maxWidth: 180,
              textAlign: 'center',
              whiteSpace: 'pre-line',
              pointerEvents: 'auto',
              zIndex: 9999,
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleTooltipClose();
            }}
          >
            {tooltip.text}
          </div>
        </foreignObject>
      )}
    </>
  );
}

export default memo(GroupsStageChart);
