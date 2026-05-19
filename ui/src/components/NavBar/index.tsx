import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';

import { useAuth } from '@/contexts/AuthContext';
import { useDrawerContext } from '@/contexts/DrawerContext';
import portalLogo from '@/images/small-logo.svg';
import { ROUTES } from '@/utils/constants';
import { Menu, PersonOutline } from '@mui/icons-material';
import {
  AppBar,
  Avatar,
  Box,
  ButtonBase,
  IconButton,
  Toolbar,
} from '@mui/material';

export const NavBar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const { toggleDrawerOpen } = useDrawerContext();

  const { user } = useAuth();

  const company = user?.membership.company;
  const companyLogo = company?.logo;
  const companyLogoAlt = t('{{name}} logo', { name: company?.display_name });

  const handleClickLogo = () => {
    if (/^\/home(?:\/.*)?$/.test(pathname)) {
      router.replace(ROUTES.home);
      return;
    }
    router.push(ROUTES.home);
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static" sx={{ backgroundColor: 'background.default' }}>
        <Toolbar
          sx={{
            color: 'black',
            margin: { xs: '16px', md: '24px' },
            borderRadius: '12px',
            backgroundColor: 'background.paper',
            p: '16px',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <IconButton
              size="large"
              edge="start"
              color="inherit"
              aria-label="open drawer"
              onClick={toggleDrawerOpen}
              sx={{ mr: 2 }}
            >
              <Menu />
            </IconButton>

            <ButtonBase onClick={handleClickLogo}>
              <Avatar
                variant="square"
                sx={[
                  { width: 173, height: 48, bgcolor: 'transparent' },
                  !!companyLogo && {
                    '& img': { objectFit: 'cover', objectPosition: 'center' },
                  },
                ]}
              >
                <Image
                  src={companyLogo || portalLogo}
                  alt={
                    companyLogo ? companyLogoAlt : t('Logo portal de repasse')
                  }
                  priority
                  fill
                />
              </Avatar>
            </ButtonBase>
          </Box>
          <Box display="flex" gap={2}>
            <IconButton
              edge="end"
              aria-label="account of current user"
              aria-haspopup="true"
              color="inherit"
              onClick={() => {
                if (/^\/meu-perfil(?:\/.*)?$/.test(pathname)) {
                  router.replace(ROUTES.my_profile.index);
                  return;
                }
                router.push(ROUTES.my_profile.index);
              }}
            >
              <Avatar
                sx={{ width: 32, height: 32, backgroundColor: '#D6D6D6' }}
                src={user?.avatar ?? ''}
              >
                <PersonOutline sx={{ color: 'text.secondary', opacity: 0.5 }} />
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
    </Box>
  );
};
