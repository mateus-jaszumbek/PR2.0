'use client';
import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';

import withGuestPage from '@/components/HOC/withGuestPage';
import backgroundImage from '@/images/background-login.svg';
import logoLight from '@/images/logo-light.svg';
import { Box, useMediaQuery, useTheme } from '@mui/material';

interface PublicRoutesLayout {
  children: ReactNode;
}

function PublicRoutesLayout({ children }: PublicRoutesLayout) {
  const { t } = useTranslation();
  const theme = useTheme();
  const smUp = useMediaQuery(theme.breakpoints.up('sm'));

  return (
    <Box
      component="main"
      sx={({ breakpoints }) => ({
        minHeight: '100%',
        height: { xs: '100%', sm: 'fit-content' },
        py: { md: 4 },
        [breakpoints.up('md')]: { justifyContent: 'space-around' },
        [breakpoints.up('sm')]: {
          background: `linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url(${backgroundImage.src}) no-repeat left/cover`,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
        },
      })}
    >
      {smUp && (
        <Image src={logoLight} alt={t('Logo do portal de repasse')} priority />
      )}

      {children}
    </Box>
  );
}

export default withGuestPage(PublicRoutesLayout);
