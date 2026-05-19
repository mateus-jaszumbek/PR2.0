'use client';
import { useLayoutEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { UserFields } from '@/components/Configurations/Users/RegistrationInviteUserForm/UserFields';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { ICompanyInvite } from '@/types/api/companyInvites';
import { IPermission, IPermissionModule } from '@/types/api/permissions';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import { getInviteUserSchema } from '@/validators/companyInvites';
import { zodResolver } from '@hookform/resolvers/zod';
import { KeyboardBackspace } from '@mui/icons-material';
import {
  Box,
  Breadcrumbs,
  Button,
  IconButton,
  Typography,
  useMediaQuery,
} from '@mui/material';

export default function InviteUser() {
  const { t } = useTranslation();

  const router = useRouter();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const { user } = useAuth();

  const [permissions, setPermissions] = useState<IPermissionModule[]>([]);
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  const [selectedPermissionGroup, setSelectedPermissionGroup] = useState<
    IPermission[]
  >([]);

  const initialValues = {
    name: '',
    phone: '',
    cpf: '',
    avatar: '',
    email: '',
    is_admin: false,
    own_data_only: false,
    groups: [],
    user_permissions: [],
  };

  const handleSubmit = async (data: FieldValues) => {
    const filteredPermissionIds = selectedPermissions.filter(
      (id) => !selectedPermissionGroup.some((perm) => perm.id === id),
    );

    const transformedData = {
      name: data.name,
      phone: data.phone,
      cpf: data.cpf,
      avatar: data.avatar,
      email: data.email,
      membership: {
        is_admin: data.is_admin,
        own_data_only: data.own_data_only,
      },
      groups: data.groups,
      user_permissions:
        selectedPermissions.length > 0 ? filteredPermissionIds : [],
    };

    const [_, companyInviteError] = await handleErrorAsync(async () => {
      await api.post<ICompanyInvite>('/api/company_invites/', transformedData);
    });

    if (companyInviteError) {
      Toast('error', companyInviteError.message);
      return;
    }

    Toast('success', t('Convite enviado com sucesso!'));

    router.push('/configuracoes/usuarios');
  };

  const handleGetPermissions = async () => {
    const [permissions, permissionsError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IPermissionModule[]>(
        '/auth/permission_modules/',
      );
      return data;
    });

    if (permissionsError) {
      Toast('error', permissionsError.message);
      return;
    }

    setPermissions(permissions);
    setLoadingPermissions(false);
  };

  useLayoutEffect(() => {
    if (!user) return;

    if (hasFullPermissions(user) || hasPermission(user, 'add_companyinvite')) {
      handleGetPermissions();
    } else {
      Toast('error', t('Você não tem permissão para acessar essa página'));
      router.push(ROUTES.settings.users.index);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
      }}
    >
      {!mdDown && (
        <Breadcrumbs
          aria-label="breadcrumb"
          sx={{ fontSize: '12px', color: '#000000' }}
        >
          <Link href={ROUTES.settings.index}>{t('Configurações')}</Link>
          <Link href={ROUTES.settings.users.index}>{t('Usuários')}</Link>
          <Typography fontSize={12} color="#808080">
            {t('Convidar usuário')}
          </Typography>
        </Breadcrumbs>
      )}
      <CustomForm
        onSubmit={handleSubmit}
        resolver={zodResolver(getInviteUserSchema())}
        defaultValues={initialValues}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
        }}
      >
        {({ formState: { isSubmitting } }) => (
          <Box
            sx={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <Box
              display="flex"
              flexDirection="row"
              alignItems="center"
              justifyContent={mdDown ? 'center' : 'left'}
              width="100%"
              position="relative"
            >
              {mdDown && (
                <IconButton
                  LinkComponent={Link}
                  href={ROUTES.settings.users.index}
                  sx={{ position: 'absolute', left: 0 }}
                >
                  <KeyboardBackspace />
                </IconButton>
              )}
              <Typography variant="h6">{t('Convidar usuário')}</Typography>
            </Box>
            {!loadingPermissions && (
              <UserFields
                permissions={permissions}
                setSelectedPermissions={setSelectedPermissions}
                selectedPermissions={selectedPermissions}
                setSelectedPermissionGroup={setSelectedPermissionGroup}
                selectedPermissionGroup={selectedPermissionGroup}
                isInviteUser
              />
            )}
            <Box
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                justifyContent: 'center',
                position: { xs: 'static', md: 'absolute' },
                mb: { xs: 4, md: 0 },
                gap: 2,
                right: 0,
                top: 0,
              }}
            >
              <Button
                LinkComponent={Link}
                href={ROUTES.settings.users.index}
                sx={{
                  textTransform: 'none',
                  width: { xs: '100%', md: 'fit-content' },
                }}
                variant="outlined"
                fullWidth
              >
                {t('Cancelar')}
              </Button>
              <Button
                sx={{
                  textTransform: 'none',
                  width: { xs: '100%', md: 'fit-content' },
                }}
                loading={isSubmitting}
                variant="contained"
                type="submit"
                fullWidth
              >
                {t('Enviar convite')}
              </Button>
            </Box>
          </Box>
        )}
      </CustomForm>
    </Box>
  );
}
