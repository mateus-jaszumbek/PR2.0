'use client';

import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import InformationRows from '@/components/InformationRows';
import UserAvatar from '@/components/MyProfile/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { ROUTES } from '@/utils/constants';
import { formatPhoneNumber } from '@/utils/index';
import { ExitToApp } from '@mui/icons-material';
import { Box, Button, Container, Typography } from '@mui/material';

export default function MyProfilePage() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();

  const userInformation = [
    { label: t('Nome completo'), value: user?.name },
    {
      label: t('Celular'),
      value: formatPhoneNumber(user?.phone ?? ''),
      warningTooltip:
        user?.phone &&
        !user?.verified_phone &&
        t('Verificação de celular pendente'),
    },
    {
      label: t('E-mail'),
      value: user?.email,
      warningTooltip:
        user?.email &&
        !user?.verified_email &&
        t('Verificação de e-mail pendente'),
    },
  ];

  return (
    <>
      <BreadCrumbsHeader title={t('Meu perfil')} />

      <Container
        maxWidth="md"
        sx={{
          py: 3,
          px: '0px !important',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
        }}
      >
        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
          <UserAvatar />
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 500 }}>
            {user?.name}
          </Typography>

          {user?.membership.is_admin && (
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t('Administrador')}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            width: 'min(672px, 100%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <InformationRows
            sx={{ border: '1px solid #0000001A', borderRadius: 4, p: 2 }}
            rows={userInformation}
          >
            <Button
              variant="outlined"
              LinkComponent={Link}
              href={ROUTES.my_profile.edit}
              sx={{
                px: 3,
                my: 2,
                width: 'fit-content',
                textTransform: 'none',
                alignSelf: 'flex-end',
              }}
            >
              {t('Editar informações')}
            </Button>
          </InformationRows>

          <InformationRows
            sx={{ border: '1px solid #0000001A', borderRadius: 4, p: 2 }}
            rows={[{ label: t('Senha'), value: '**************' }]}
          >
            <Button
              variant="outlined"
              LinkComponent={Link}
              href={ROUTES.my_profile.edit_password}
              sx={{
                px: 3,
                my: 2,
                width: 'fit-content',
                textTransform: 'none',
                alignSelf: 'flex-end',
              }}
            >
              {t('Editar senha')}
            </Button>
          </InformationRows>

          <Button
            onClick={async () => await signOut()}
            startIcon={<ExitToApp fontSize="medium" />}
            sx={{
              color: 'text.secondary',
              textTransform: 'none',
              width: 'fit-content',
              ml: -2.5,
              px: 3,
            }}
          >
            <Typography variant="body2">{t('Sair')}</Typography>
          </Button>
        </Box>
      </Container>
    </>
  );
}
