'use client';
import { ElementType, MouseEvent, ReactNode, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

import { useAuth } from '@/contexts/AuthContext';
import { useDrawerContext } from '@/contexts/DrawerContext';
import logo from '@/images/small-logo.svg';
import { Toast } from '@/lib/Toast';
import { theme } from '@/theme';
import { ROUTES } from '@/utils/constants';
import { hasModulePermission, PlanModule } from '@/utils/plans';
import {
  DashboardOutlined,
  HelpOutlineOutlined,
  HouseOutlined,
  InsertDriveFileOutlined,
  PeopleAltOutlined,
  SettingsOutlined,
  SummarizeOutlined,
} from '@mui/icons-material';
import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemButtonProps,
  ListItemIcon,
  ListItemText,
  useMediaQuery,
} from '@mui/material';
interface SideMenuProps {
  children: ReactNode;
}

const MenuOptions = {
  HOME: ROUTES.home,
  CUSTOMERS: ROUTES.customers.index,
  ANALYSIS: ROUTES.analysis.index,
  CONTRACTS: ROUTES.contracts.index,
  REPORTS: ROUTES.reports,
  SETTINGS: ROUTES.settings.index,
  HELP: ROUTES.help,
} as const;

type Options = (typeof MenuOptions)[keyof typeof MenuOptions];

type MenuItemProps = {
  text: string;
  href: string;
  Icon: ElementType;
} & ListItemButtonProps<'a'>;

const MenuItem = (props: MenuItemProps) => {
  const { Icon, text, ...listItemProps } = props;
  const { isDrawerOpen } = useDrawerContext();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <ListItemButton
      LinkComponent={NextLink}
      {...listItemProps}
      sx={{
        minWidth: 'auto',
        padding: '16px 16px',
        display: 'flex',
        gap: '22px',
        height: '56px',
        borderRadius: '100px',
        width: !isDrawerOpen && !mdDown ? '70px' : '96%',
        marginLeft: '5px',
        ...listItemProps.sx,
      }}
    >
      <ListItemIcon sx={{ minWidth: '0', paddingLeft: '8px' }}>
        <Icon />
      </ListItemIcon>

      <ListItemText
        primary={text}
        sx={{ display: !isDrawerOpen && !mdDown ? 'none' : 'flex' }}
      />
    </ListItemButton>
  );
};

const MenuHeader = () => {
  const mdDown = useMediaQuery((theme) => theme.breakpoints.down('md'));

  return (
    <>
      {mdDown && (
        <>
          <Image
            src={logo}
            alt="Logo portal de repasse"
            width={106}
            style={{ margin: '24px 24px 16px 24px' }}
          />
          <Divider />
        </>
      )}
    </>
  );
};

export const SideMenu = ({ children }: SideMenuProps) => {
  const path = usePathname();
  const { user } = useAuth();
  const { t } = useTranslation();
  const mdDown = useMediaQuery((theme) => theme.breakpoints.down('md'));

  const { isDrawerOpen, toggleDrawerOpen } = useDrawerContext();

  const selectedItem = useMemo(
    () => `/${path.split('/').filter(Boolean)[0]}`,
    [path],
  );

  const hasModuleAvailable = (moduleRef: PlanModule) => {
    return hasModulePermission(moduleRef, user);
  };

  const makeHandleSelectOption = (option: Options, moduleRef?: PlanModule) => {
    return (e: MouseEvent<HTMLAnchorElement>) => {
      if (moduleRef && !hasModuleAvailable(moduleRef)) {
        const message = t(
          'Este módulo não está disponível no seu plano atual!',
        );
        Toast('warning', message);
        e.preventDefault();
        return;
      }

      isDrawerOpen && toggleDrawerOpen();
    };
  };

  return (
    <>
      <Drawer
        open={isDrawerOpen}
        onClose={toggleDrawerOpen}
        variant={mdDown ? 'temporary' : 'permanent'}
        sx={{
          '& .MuiPaper-root': {
            marginTop: { xs: 0, md: '128px' },
            marginX: { xs: 0, md: '24px' },
            borderRadius: { xs: '0 12px 12px 0', md: '12px' },
            border: 'none',
            height: { xs: '100%', md: 'calc(100% - 152px)' },
            overflow: 'hidden',
          },
          '& .MuiDrawer-paper': {
            transition: 'width 100ms ease-in-out',
            width: {
              xs: '287px',
              md: isDrawerOpen ? '287px' : '80px',
            },
          },
        }}
      >
        <Box width="287px" height={{ xs: 'calc(100% - 78px)', md: '100%' }}>
          <MenuHeader />

          <List
            component="nav"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
            }}
          >
            <Box display="flex" flexDirection="column" gap={0.5}>
              <MenuItem
                href={MenuOptions.HOME}
                Icon={HouseOutlined}
                text={t('Início')}
                selected={selectedItem === MenuOptions.HOME}
                onClick={makeHandleSelectOption(MenuOptions.HOME)}
              />

              <MenuItem
                href={MenuOptions.CUSTOMERS}
                Icon={PeopleAltOutlined}
                text={t('Clientes')}
                selected={selectedItem === MenuOptions.CUSTOMERS}
                onClick={makeHandleSelectOption(MenuOptions.CUSTOMERS)}
              />

              <MenuItem
                href={
                  hasModuleAvailable('analyze') ? MenuOptions.ANALYSIS : '/'
                }
                Icon={DashboardOutlined}
                text={t('Análises')}
                selected={selectedItem === MenuOptions.ANALYSIS}
                onClick={makeHandleSelectOption(
                  MenuOptions.ANALYSIS,
                  'analyze',
                )}
              />

              <MenuItem
                href={
                  hasModuleAvailable('contract') ? MenuOptions.CONTRACTS : '/'
                }
                Icon={InsertDriveFileOutlined}
                text={t('Contratos')}
                selected={selectedItem === MenuOptions.CONTRACTS}
                onClick={makeHandleSelectOption(
                  MenuOptions.CONTRACTS,
                  'contract',
                )}
              />

              <MenuItem
                href={MenuOptions.REPORTS}
                Icon={SummarizeOutlined}
                text={t('Relatórios')}
                selected={selectedItem === MenuOptions.REPORTS}
                onClick={makeHandleSelectOption(MenuOptions.REPORTS)}
              />
            </Box>
            <Box>
              <Divider />

              <MenuItem
                href={MenuOptions.SETTINGS}
                Icon={SettingsOutlined}
                text={t('Configurações')}
                selected={selectedItem === MenuOptions.SETTINGS}
                onClick={makeHandleSelectOption(MenuOptions.SETTINGS)}
                sx={{ marginTop: '8px' }}
              />

              <MenuItem
                href={MenuOptions.HELP}
                Icon={HelpOutlineOutlined}
                text={t('Ajuda')}
                selected={selectedItem === MenuOptions.HELP}
                onClick={makeHandleSelectOption(MenuOptions.HELP)}
              />
            </Box>
          </List>
        </Box>
      </Drawer>

      <Box
        height={{ xs: 'calc(100% - 136px)', md: 'calc(100% - 152px)' }}
        marginLeft={{ xs: '16px', md: isDrawerOpen ? '338px' : '130px' }}
        marginRight={{ xs: '16px', md: '24px' }}
        sx={{
          backgroundColor: 'background.paper',
          borderRadius: '12px',
          overflow: 'hidden',
        }}
      >
        {children}
      </Box>
    </>
  );
};
