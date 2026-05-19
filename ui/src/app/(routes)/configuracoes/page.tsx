'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import ConfigurationsMenu from '@/components/Configurations/ConfigurationMenu';
import ConfigurationSearch from '@/components/Configurations/ConfigurationSearch';
import RemainingTrialDays from '@/components/Configurations/RemainingTrialDays';
import { theme } from '@/theme';
import { KeyboardBackspace, Search } from '@mui/icons-material';
import { Box, IconButton, Typography, useMediaQuery } from '@mui/material';

export default function Configurations() {
  const { t } = useTranslation();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const [isOpenSearch, setIsOpenSearch] = useState(false);

  const handleOpenSearch = () => {
    setIsOpenSearch(true);
  };

  return (
    <>
      <Box
        display="flex"
        flexDirection={mdDown ? 'row' : 'column'}
        alignItems={mdDown ? 'center' : 'flex-start'}
        justifyContent={mdDown ? 'space-between' : 'flex-start'}
        width="100%"
      >
        {mdDown && (
          <Link href={isOpenSearch ? '#' : '/home'} passHref>
            <IconButton
              onClick={() => {
                if (isOpenSearch) {
                  setIsOpenSearch(false);
                }
              }}
              sx={{ p: 0 }}
            >
              <KeyboardBackspace />
            </IconButton>
          </Link>
        )}
        <Typography
          variant="h6"
          width="100%"
          textAlign={mdDown ? 'center' : 'left'}
          pr={isOpenSearch ? '24px' : 0}
        >
          {t('Configurações')}
        </Typography>
        {mdDown && !isOpenSearch && (
          <IconButton
            type="button"
            aria-label="search"
            onClick={handleOpenSearch}
            sx={{ p: 0 }}
          >
            <Search />
          </IconButton>
        )}
      </Box>

      {mdDown && (
        <>
          {!isOpenSearch && <ConfigurationsMenu />}
          {isOpenSearch && (
            <Box
              display="flex"
              width="100%"
              flexDirection="column"
              gap={3}
              mt={3}
            >
              <RemainingTrialDays />
              <ConfigurationSearch />
            </Box>
          )}
        </>
      )}

      {!mdDown && (
        <Box display="flex">
          <ConfigurationsMenu />

          <Box
            display="flex"
            width="100%"
            flexDirection="column"
            gap={3}
            mt={3}
          >
            <RemainingTrialDays />
            <ConfigurationSearch />
          </Box>
        </Box>
      )}
    </>
  );
}
