import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import { ROUTES } from '@/utils/constants';
import {
  AppRegistrationOutlined,
  BadgeOutlined,
  PeopleAltOutlined,
} from '@mui/icons-material';
import { Box, Typography } from '@mui/material';

export default function ConfigurationSearch() {
  const { t } = useTranslation();

  return (
    <Box display="flex" width="100%" flexDirection="column" gap="24px">
      <Typography variant="subtitle1">
        {t('Configurações mais acessadas')}
      </Typography>
      <Box display="flex" justifyContent="space-between" gap="16px">
        <Box
          component={Link}
          sx={{
            backgroundColor: 'background.default',
            borderRadius: '8px',
            padding: '16px',
            width: '100%',
          }}
          href={ROUTES.settings.users.index}
        >
          <PeopleAltOutlined sx={{ fontSize: '52px', color: '#49454F' }} />
          <Typography
            sx={{ color: '#49454F', fontWeight: 'medium', fontSize: '14px' }}
          >
            {t('Usuários')}
          </Typography>
          <Typography sx={{ fontSize: '12px', color: '#49454F' }}>
            {t('Convide e gerencie os usuários que terão acesso ao portal')}
          </Typography>
        </Box>
        <Box
          component={Link}
          sx={{
            backgroundColor: 'background.default',
            borderRadius: '8px',
            padding: '16px',
            width: '100%',
          }}
          href={ROUTES.settings.access_profiles.index}
        >
          <BadgeOutlined sx={{ fontSize: '52px', color: '#49454F' }} />
          <Typography
            sx={{ color: '#49454F', fontWeight: 'medium', fontSize: '14px' }}
          >
            {t('Perfis de acesso')}
          </Typography>
          <Typography sx={{ fontSize: '12px', color: '#49454F' }}>
            {t('Adicione e gerencie os perfis de acesso dos usuários')}
          </Typography>
        </Box>
        <Box
          component={Link}
          sx={{
            backgroundColor: 'background.default',
            borderRadius: '8px',
            padding: '16px',
            width: '100%',
          }}
          href={ROUTES.settings.custom_fields.index}
        >
          <AppRegistrationOutlined
            sx={{ fontSize: '52px', color: '#49454F' }}
          />
          <Typography
            sx={{ color: '#49454F', fontWeight: 'medium', fontSize: '14px' }}
          >
            {t('Campos personalizados')}
          </Typography>
          <Typography sx={{ fontSize: '12px', color: '#49454F' }}>
            {t('Crie e gerencie campos personalizados para suas necessidades')}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
