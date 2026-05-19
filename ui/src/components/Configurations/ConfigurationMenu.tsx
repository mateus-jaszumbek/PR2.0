'use client';
import { ElementType, MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import Link, { LinkProps } from 'next/link';

import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { ROUTES } from '@/utils/constants';
import {
  hasFullPermissions,
  hasPermission,
  PermissionCodeName,
} from '@/utils/permissions';
import {
  AppRegistrationOutlined,
  BadgeOutlined,
  BrandingWatermarkOutlined,
  BusinessOutlined,
  DashboardOutlined,
  InsertLinkOutlined,
  NotificationsActiveOutlined,
  PeopleAltOutlined,
  StarOutline,
  StarsOutlined,
  WorkOutlineOutlined,
} from '@mui/icons-material';
import {
  Box,
  List,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

const MenuItem = ({
  icon: Icon = DashboardOutlined,
  text,
  href,
  sx,
  ...props
}: {
  icon?: ElementType;
  text: string;
  href: string;
  sx?: object;
} & LinkProps) => {
  return (
    <Link
      {...props}
      style={{
        minWidth: 'auto',
        display: 'flex',
        alignItems: 'center',
        gap: '22px',
        height: '56px',
        width: '100%',
        padding: '0',
        textWrap: 'nowrap',
        ...sx,
      }}
      href={href}
    >
      <ListItemIcon sx={{ minWidth: '0' }}>
        <Icon />
      </ListItemIcon>
      <ListItemText
        sx={{ '& .MuiTypography-root': { fontSize: '14px' } }}
        primary={text}
      />
    </Link>
  );
};

export default function ConfigurationsMenu() {
  const { t } = useTranslation();
  const { user } = useAuth();

  if (!user) return;

  const handleClickLink = (
    permission: PermissionCodeName,
    forbiddenMessage: string,
  ) => {
    return (event: MouseEvent) => {
      if (!hasPermission(user, permission)) {
        Toast('warning', forbiddenMessage);
        event.preventDefault();
      }
    };
  };

  return (
    <List
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '24px',
        mt: '18px',
        mr: '16px',
        width: '300px',
      }}
      component="nav"
    >
      {hasFullPermissions(user) && (
        <Box>
          <Typography variant="caption" color="text.secondary">
            {t('Administrador')}
          </Typography>
          <MenuItem
            text={t('Tokens de cadastro')}
            icon={InsertLinkOutlined}
            href={ROUTES.settings.tokens.index}
          />
          <MenuItem
            text={t('Planos')}
            icon={StarsOutlined}
            href={ROUTES.settings.plans}
          />
        </Box>
      )}
      <Box>
        <Typography variant="caption" color="text.secondary">
          {t('Pessoas')}
        </Typography>
        <MenuItem
          text={t('Usuários')}
          icon={PeopleAltOutlined}
          href={ROUTES.settings.users.index}
        />
        <MenuItem
          text={t('Perfis de acesso')}
          icon={BadgeOutlined}
          href={ROUTES.settings.access_profiles.index}
        />
        <MenuItem
          text={t('Parceiros')}
          icon={WorkOutlineOutlined}
          href={ROUTES.settings.partners.index}
        />
      </Box>
      <Box>
        <Typography variant="caption" color="text.secondary">
          {t('Empresa')}
        </Typography>
        <MenuItem
          text={t('Dados da empresa')}
          icon={BusinessOutlined}
          href={ROUTES.settings.company_data}
          onClick={handleClickLink(
            'view_company',
            t('Você não tem permissão para ver os dados da empresa'),
          )}
        />

        <MenuItem
          text={t('Meu plano')}
          icon={StarOutline}
          href={ROUTES.settings.my_plan}
          onClick={handleClickLink(
            'view_plan',
            t('Você não tem permissão para ver o plano contratado'),
          )}
        />
      </Box>

      <Box>
        <Typography variant="caption" color="text.secondary">
          {t('Notificações')}
        </Typography>
        <MenuItem
          text={t('Notificações')}
          icon={NotificationsActiveOutlined}
          href={ROUTES.settings.notifications.index}
        />
      </Box>
      <Box>
        <Typography variant="caption" color="text.secondary">
          {t('Workflow')}
        </Typography>
        <MenuItem
          text={t('Campos personalizados')}
          icon={AppRegistrationOutlined}
          href={ROUTES.settings.custom_fields.index}
        />
        <MenuItem
          text={t('Grupos e etapas')}
          icon={BrandingWatermarkOutlined}
          href={ROUTES.settings.groups_and_stages.index}
        />
      </Box>
    </List>
  );
}
