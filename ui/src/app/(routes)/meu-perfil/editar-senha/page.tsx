'use client';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import EditUserPasswordForm from '@/components/MyProfile/EditUserPasswordForm';
import { ROUTES } from '@/utils/constants';
import { Box, Container } from '@mui/material';

const EditUserPasswordPage = () => {
  const { t } = useTranslation();

  const headerBreadcrumbs = [
    { label: t('Meu perfil'), href: ROUTES.my_profile.index },
    { label: t('Editar senha') },
  ];

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <BreadCrumbsHeader
        title={t('Editar senha')}
        breadcrumbsLinks={headerBreadcrumbs}
      />

      <Container maxWidth="sm" sx={{ pt: 6, height: '100%' }}>
        <Box sx={{ height: '100%' }}>
          <EditUserPasswordForm />
        </Box>
      </Container>
    </Box>
  );
};

export default EditUserPasswordPage;
