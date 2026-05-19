'use client';

import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import EditUserForm from '@/components/MyProfile/EditUserForm';
import { ROUTES } from '@/utils/constants';
import { Box, Container } from '@mui/material';

const EditUserInfoPage = () => {
  const { t } = useTranslation();

  const headerBreadcrumbs = [
    { label: t('Meu perfil'), href: ROUTES.my_profile.index },
    { label: t('Editar informações') },
  ];

  return (
    <Box
      sx={{
        borderRadius: 2,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <BreadCrumbsHeader
        title={t('Editar informações')}
        breadcrumbsLinks={headerBreadcrumbs}
      />

      <Container
        maxWidth="sm"
        sx={{ pt: 6, px: '0px !important', height: '100%' }}
      >
        <Box sx={{ height: '100%' }}>
          <EditUserForm />
        </Box>
      </Container>
    </Box>
  );
};

export default EditUserInfoPage;
