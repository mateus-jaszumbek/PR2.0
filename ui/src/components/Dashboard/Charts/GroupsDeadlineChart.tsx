import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { getTotalFromStage } from '@/components/Dashboard';
import { getWorkflowLabel } from '@/components/Module/List';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useDownloadAsImage } from '@/hooks/useDownloadAsImage';
import { theme } from '@/theme';
import { DownloadOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  CircularProgress,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { getPieCoordinates, PieChart, PieSeries } from '@mui/x-charts';
import { useDrawingArea, usePieSeries } from '@mui/x-charts/hooks';

const GroupsDeadlineChart = () => {
  const { t } = useTranslation();
  const { metrics, isLoading } = useDashboardMetrics();
  const { download, ref } = useDownloadAsImage({ width: '990px' });
  const { setIsLoading } = useLoading();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const chartName = t('Percentual de registros');

  const sx = {
    backgroundColor: 'background.paper',
    flexGrow: 1,
    border: '1px solid #0000001A',
    borderRadius: 2,
    p: { xs: 2, md: 3 },
    position: 'relative',
    pb: { xs: 10, md: 3 },
    minHeight: '350px',
  };

  const handleClickDownload = async () => {
    setIsLoading(true);
    await download({ fileName: chartName }).finally(() => setIsLoading(false));
  };

  const groups = useMemo(
    () =>
      metrics?.groups.map((group) => ({
        id: group.id,
        name: getWorkflowLabel(group),
        total: getTotalFromStage(group.stages, 'total_count'),
        withinDeadline: getTotalFromStage(
          group.stages,
          'within_deadline_count',
        ),
      })) ?? [],
    [metrics],
  );

  const hasAnyData = groups.some((g) => g.total > 0);

  return (
    <Box display="flex" flexDirection="column" gap={3} sx={{ ...sx }} ref={ref}>
      <Box display="flex" alignItems="center" gap={2}>
        <Typography variant={mdUp ? 'h6' : 'subtitle1'} fontWeight={600}>
          {chartName}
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

      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <CircularProgress size={48} />
        </Box>
      )}

      {!isLoading && !hasAnyData && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <Typography color="text.secondary" variant="body2" m="0 auto" mb={2}>
            {t('Sem dados para exibir')}
          </Typography>
        </Box>
      )}

      {!isLoading && hasAnyData && (
        <Box
          display="flex"
          sx={{ flexWrap: 'wrap', gap: 3, justifyContent: 'center' }}
        >
          {groups.map(({ id, name, total, withinDeadline }) => (
            <Box
              key={id}
              display="flex"
              sx={{ flex: '1 1 260px', justifyContent: 'center', height: 200 }}
            >
              <Box sx={{ width: 'min(100%, 350px)' }}>
                <CustomPieChart
                  name={name}
                  total={total}
                  withinDeadline={withinDeadline}
                />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
};

type CustomPieChartProps = {
  total: number;
  withinDeadline: number;
  name: string;
};

function CustomPieChart({ total, withinDeadline, name }: CustomPieChartProps) {
  const { t } = useTranslation();

  const on = { color: '#3CAC6F', label: t('No prazo') };
  const out = { color: '#CB524E', label: t('Fora do prazo') };

  const deadlineOut = total - withinDeadline;

  const series: PieSeries = {
    paddingAngle: !withinDeadline || !deadlineOut ? 0 : 2,
    startAngle: -90,
    endAngle: 90,
    outerRadius: '130%',
    innerRadius: '90%',
    cy: '80%',
    data: [
      { label: on.label, value: withinDeadline, color: on.color },
      { label: out.label, value: deadlineOut, color: out.color },
    ],
  };

  const pieSeries: PieSeries[] = total > 0 ? [series] : [];

  return (
    <PieChart
      series={pieSeries}
      localeText={{
        loading: t('Carregando os dados...'),
        noData: t('Sem dados para exibir'),
      }}
      hideLegend
    >
      <CustomPieMetadata title={name} />
    </PieChart>
  );
}

function CustomPieMetadata({ title }: { title: string }) {
  const { t } = useTranslation();
  const [pieSeries] = usePieSeries();
  const { data, innerRadius, outerRadius } = pieSeries ?? {};

  const { width, height, top } = useDrawingArea();

  const { cx, cy, availableRadius } = getPieCoordinates(
    { cx: pieSeries?.cx, cy: pieSeries?.cy },
    { width, height },
  );

  const inner = getPercentageValue(innerRadius ?? 0, availableRadius);
  const outer = getPercentageValue(outerRadius ?? 0, availableRadius);

  const baseY = cy + 20;
  const radiusMiddle = (outer - inner) / 2;

  const onTime = data?.[0]?.value;

  const totalItems = data?.reduce((acc, { value }) => (acc += value), 0) ?? 0;
  const onTimeText = t('No prazo ({{onTime}})', { onTime });

  const percentageText = `${Math.ceil((onTime / totalItems) * 100)}%`;

  const cutText = (text: string) => {
    const textWidth = text.length * 9;
    if (textWidth > width) return `${text.slice(0, Math.ceil(width / 9))}...`;
    return text;
  };

  const hasData = totalItems > 0;

  return (
    <g>
      <text
        y={hasData ? height - cy - 20 : top + 20}
        x={cx - getTextMiddle(cutText(title))}
        fontSize={14}
        fill={theme.palette.text.secondary}
      >
        {cutText(title)}
      </text>

      {hasData && (
        <>
          <text
            y={baseY}
            x={cx - inner - radiusMiddle}
            fontSize={14}
            fill={theme.palette.text.secondary}
          >
            0
          </text>

          <text
            y={baseY - 22}
            x={width / 2 - getTextMiddle(percentageText, 20, '500')}
            fontSize={20}
            fontWeight={500}
          >
            {percentageText}
          </text>

          <text
            y={baseY}
            x={cx - getTextMiddle(onTimeText)}
            fontSize={14}
            fill={theme.palette.text.secondary}
          >
            {onTimeText}
          </text>

          <text
            y={baseY}
            x={cx + inner + radiusMiddle - getTextMiddle(String(totalItems))}
            fontSize={14}
            fill={theme.palette.text.secondary}
          >
            {totalItems}
          </text>
        </>
      )}
    </g>
  );
}

function getTextMiddle(
  text: string,
  fontSize: number = 14,
  fontWeight: string = '400',
) {
  return measureSvgText({ text, fontSize, fontWeight }).width / 2 - 5;
}

function getPercentageValue(value: number | string, refValue: number) {
  if (typeof value === 'number') return value;
  if (value === '100%') return refValue;
  if (value.endsWith('%')) {
    const percentage = Number.parseFloat(value.slice(0, value.length - 1));
    if (!Number.isNaN(percentage)) return (percentage * refValue) / 100;
  }
  if (value.endsWith('px')) {
    const val = Number.parseFloat(value.slice(0, value.length - 2));
    if (!Number.isNaN(val)) return val;
  }
  throw new Error(
    `MUI X Charts: Received an unknown value "${value}". It should be a number, or a string with a percentage value.`,
  );
}

type MeasureSVGTextParams = {
  text: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
};

export function measureSvgText(p: MeasureSVGTextParams) {
  const { text, fontSize = 16, fontFamily = 'Roboto', fontWeight = '400' } = p;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.style.position = 'absolute';
  svg.style.visibility = 'hidden';
  svg.style.top = '-1000px';

  const textElem = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'text',
  );
  textElem.setAttribute('font-size', String(fontSize));
  textElem.setAttribute('font-family', fontFamily);
  textElem.setAttribute('font-weight', fontWeight);
  textElem.textContent = text;

  svg.appendChild(textElem);
  document.body.appendChild(svg);

  const bbox = textElem.getBBox();

  document.body.removeChild(svg);

  return { width: bbox.width, height: bbox.height };
}

export default memo(GroupsDeadlineChart);
