'use client';
import { useLayoutEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { UserFields } from '@/components/Configurations/Users/RegistrationInviteUserForm/UserFields';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { IPermission, IPermissionModule } from '@/types/api/permissions';
import { IUser } from '@/types/api/users';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasPermission, hasFullPermissions } from '@/utils/permissions';
import { KeyboardBackspace } from '@mui/icons-material';
import {
  Breadcrumbs,
  Button,
  IconButton,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { Box } from '@mui/material';

export default function EditUser() {
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const router = useRouter();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const { setIsLoading } = useLoading();
  const { user } = useAuth();
  const [selectedInitialUserEdit, setSelectedInitialUserEdit] =
    useState<IUser>();
  const [permissions, setPermissions] = useState<IPermissionModule[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [selectedPermissionGroup, setSelectedPermissionGroup] = useState<
    IPermission[]
  >([]);
  const [newUserSelected, setNewUserSelected] = useState<IUser | null>(
    selectedInitialUserEdit || null,
  );
  const [loadingPermissions, setLoadingPermissions] = useState(true);

  const defaultValues = selectedInitialUserEdit
    ? {
        user_id: selectedInitialUserEdit.id,
        is_admin: selectedInitialUserEdit.membership.is_admin,
        own_data_only: selectedInitialUserEdit.membership.own_data_only,
        groups: selectedInitialUserEdit.groups.map((group) => group.id),
        user_permissions: selectedInitialUserEdit.user_permissions.map(
          (permission) => permission.id,
        ),
        ...selectedInitialUserEdit.user_permissions.reduce(
          (acc, permission) => ({
            ...acc,
            [`permission-${permission.codename}`]: true,
          }),
          {},
        ),
        ...selectedInitialUserEdit.groups.reduce(
          (acc, group) => ({
            ...acc,
            ...group.permissions.reduce(
              (groupAcc, permission) => ({
                ...groupAcc,
                [`permission-${permission.codename}`]: true,
              }),
              {},
            ),
          }),
          {},
        ),
      }
    : {};

  const handleSubmitForm = async (data: FieldValues) => {
    setIsLoading(true);

    const filteredPermissionIds = selectedPermissions.filter(
      (id) => !selectedPermissionGroup.some((perm) => perm.id === id),
    );

    const transformedData = {
      name: newUserSelected
        ? newUserSelected?.name
        : selectedInitialUserEdit?.name,
      membership: {
        is_admin: data.is_admin,
        own_data_only: data.own_data_only,
      },
      groups: data.groups,
      user_permissions:
        selectedPermissions.length > 0 ? filteredPermissionIds : [],
    };

    const [_, error] = await handleErrorAsync(async () => {
      await api.patch<IUser>(`/auth/users/${data.user_id}/`, transformedData);
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Usuário editado com sucesso!'));
  };

  const handleGetEditUser = async (idUser: number) => {
    setIsLoading(true, { overlayScreen: true });
    const [user, usersError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IUser>(`/auth/users/${idUser}/`);
      return data;
    }).finally(() => setIsLoading(false));

    if (usersError) {
      Toast('error', usersError.message);
      return;
    }
    setSelectedInitialUserEdit(user);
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

    if (hasFullPermissions(user) || hasPermission(user, 'change_user')) {
      const userId = searchParams.get('idUser');
      if (userId) {
        handleGetEditUser(Number(userId));
      }
      handleGetPermissions();
    } else {
      Toast('error', t('Você não tem permissão para acessar essa página'));
      router.push(ROUTES.settings.users.index);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <>
      {selectedInitialUserEdit && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            height: '100%',
            position: 'relative',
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
                {t('Editar permissões')}
              </Typography>
            </Breadcrumbs>
          )}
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
            <Typography variant="h6">{t('Usuários')}</Typography>
          </Box>
          <CustomForm
            onSubmit={handleSubmitForm}
            defaultValues={defaultValues}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            {({ formState: { isSubmitting } }) => (
              <>
                {!loadingPermissions && (
                  <UserFields
                    initialUserEdit={selectedInitialUserEdit}
                    permissions={permissions}
                    setSelectedPermissions={setSelectedPermissions}
                    selectedPermissions={selectedPermissions}
                    setSelectedPermissionGroup={setSelectedPermissionGroup}
                    selectedPermissionGroup={selectedPermissionGroup}
                    selectedInitialUserEdit={selectedInitialUserEdit}
                    setNewUserSelected={setNewUserSelected}
                    newUserSelected={newUserSelected}
                  />
                )}
                <Button
                  type="submit"
                  variant="contained"
                  loading={isSubmitting}
                  sx={{
                    width: {
                      xs: '100%',
                      md: '146px',
                    },

                    position: { sm: 'static', md: 'absolute' },
                    top: 0,
                    right: 10,
                  }}
                >
                  Salvar
                </Button>
              </>
            )}
          </CustomForm>
        </Box>
      )}
    </>
  );
}
