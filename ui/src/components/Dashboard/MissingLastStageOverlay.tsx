'use client';

import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import { useDashboardMetrics } from '@/contexts/DashboardMetricsContext';
import { ROUTES } from '@/utils/constants';
import { Box, Button, Typography } from '@mui/material';

const MissingLastStageOverlay = () => {
  const { t } = useTranslation();
  const { module } = useDashboardMetrics();

  const href = `${ROUTES.settings.groups_and_stages.index}?module=${module}`;

  const containerSx = { width: '100%', height: '100%', px: 6, borderRadius: 3 };

  const overlaySx = {
    backdropFilter: 'blur(5px)',
    position: 'absolute',
    zIndex: 10,
    left: 0,
    top: 0,
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      sx={{ ...overlaySx, ...containerSx, gap: 2 }}
    >
      <Typography
        variant="h6"
        color="primary.main"
        sx={{ fontWeight: 600, textAlign: 'center' }}
      >
        {t('Para visualização completa, defina uma etapa final!')}
      </Typography>

      <Button
        sx={{ maxWidth: '300px' }}
        LinkComponent={Link}
        variant="contained"
        href={href}
        fullWidth
      >
        {t('Definir etapa final')}
      </Button>
    </Box>
  );
};

export default MissingLastStageOverlay;
