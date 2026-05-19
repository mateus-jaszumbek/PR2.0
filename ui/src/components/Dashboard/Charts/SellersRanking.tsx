'use client';

import { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';

import MissingLastStageOverlay from '@/components/Dashboard/MissingLastStageOverlay';
import { useAuth } from '@/contexts/AuthContext';
import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import firstPlace from '@/images/first_place.svg';
import secondPlace from '@/images/second_place.svg';
import thirdPlace from '@/images/third_place.svg';
import { IMetrics, IResponsibleUsers } from '@/types/api/metrics';
import {
  Avatar,
  Box,
  CircularProgress,
  LinearProgress,
  Typography,
  useMediaQuery,
} from '@mui/material';

const SellersRanking = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { metrics: _metrics, isLoading, module } = useDashboardMetrics();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const hasLastStage = !!user?.membership.company[`last_${module}_stage`];

  const metrics = useMemo<IMetrics | null>(() => {
    if (hasLastStage) return _metrics;

    const fakeUsers = [
      { id: 1, in_last_stage_count: 10, total_count: 12, name: 'John Doe' },
      { id: 2, in_last_stage_count: 4, total_count: 7, name: 'Richard Roe' },
      { id: 3, in_last_stage_count: 2, total_count: 7, name: 'Jane Roe' },
    ];

    return { responsible_users: fakeUsers } as IMetrics;
  }, [hasLastStage, _metrics]);

  const responsibleUsers = useMemo(() => {
    return (metrics?.responsible_users ?? []).sort(
      (a, b) => (b.in_last_stage_count ?? 0) - (a.in_last_stage_count ?? 0),
    );
  }, [metrics]);

  const sx = {
    width: '100%',
    backgroundColor: 'background.paper',
    border: '1px solid #0000001A',
    borderRadius: 2,
    p: { xs: 2, md: 3 },
    position: 'relative',
    ...(isLoading && { minHeight: '250px' }),
  };

  const hasAnyData = responsibleUsers.length > 0;

  const showMissingLastStageOverlay = !isLoading && !hasLastStage;

  return (
    <Box display="flex" flexDirection="column" gap={3} sx={{ ...sx }}>
      {showMissingLastStageOverlay && <MissingLastStageOverlay />}

      <Typography variant={mdUp ? 'h6' : 'subtitle1'} fontWeight={600}>
        {t('Top vendedores')}
      </Typography>

      {isLoading && (
        <Box sx={{ display: 'grid', placeItems: 'center', flex: 1 }}>
          <CircularProgress size={48} />
        </Box>
      )}

      {!isLoading && !hasAnyData && (
        <Typography variant="body2" color="textSecondary" m="0 auto">
          {t('Sem dados para exibir')}
        </Typography>
      )}

      {!isLoading && hasAnyData && (
        <Box display="flex" flexDirection="column" gap={2}>
          {responsibleUsers.map((user, i) => (
            <ResponsibleRow
              key={user.id}
              responsibleUser={user}
              position={i + 1}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

interface IResponsibleRowProps {
  position: number;
  responsibleUser: IResponsibleUsers;
}

function ResponsibleRow({ responsibleUser, position }: IResponsibleRowProps) {
  const { t } = useTranslation();

  const { name, avatar, in_last_stage_count, total_count } = responsibleUser;

  const avatarSrc = avatar ?? undefined;

  const image = useMemo(() => {
    switch (position) {
      case 1:
        return { src: firstPlace, alt: t('Primeiro lugar') };
      case 2:
        return { src: secondPlace, alt: t('Segundo lugar') };
      case 3:
        return { src: thirdPlace, alt: t('Terceiro lugar') };
      default:
        return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  return (
    <Box
      display="grid"
      gap={1}
      gridTemplateColumns="minmax(20px, auto) auto 1fr 30px"
      alignItems="center"
    >
      <Typography variant="body2">{`#${position}`}</Typography>

      <Avatar
        src={avatarSrc}
        alt={name}
        sx={{ backgroundColor: '#E9E9E9', width: 56, height: 56 }}
      >
        {name[0]}
      </Avatar>

      <Box display="flex" flexDirection="column" ml={0.5} sx={{ minWidth: 0 }}>
        <Typography
          sx={{ textOverflow: 'ellipsis', overflow: 'hidden' }}
          variant="body2"
          noWrap
        >
          {name}
        </Typography>

        <Box display="flex" gap={1} alignItems="center">
          <Progress value={in_last_stage_count ?? 0} total={total_count} />

          <Typography
            variant="caption"
            sx={{ wordBreak: 'keep-all', color: 'text.secondary' }}
          >
            {`${in_last_stage_count ?? 0}/${total_count}`}
          </Typography>
        </Box>

        <Typography
          variant="caption"
          color="text.secondary"
          noWrap
          sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {t('Quantidade de vendas')}
        </Typography>
      </Box>

      {image && (
        <Image src={image.src} alt={image.alt} style={{ margin: '0 auto' }} />
      )}
    </Box>
  );
}

type ProgressProps = { value: number; total: number };

function Progress({ value, total }: ProgressProps) {
  const _value = total !== 0 ? Math.ceil((value / total) * 100) : 0;

  return (
    <LinearProgress
      value={_value}
      variant="determinate"
      color="inherit"
      sx={{
        width: '100%',
        height: '9px',
        color: '#c7c7c7ff',
        borderRadius: 5,
        '& .MuiLinearProgress-bar1': { backgroundColor: '#92DF92' },
      }}
    />
  );
}

export default memo(SellersRanking);
