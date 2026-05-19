'use client';
import { useEffect, useState } from 'react';
import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import Permissions from '@/components/Configurations/Permissions';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { IEditGroup } from '@/types/api/groups';
import { IPermissionModule } from '@/types/api/permissions';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import { accessProfileSchema } from '@/validators/accessProfile';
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

export default function NewAccessProfile() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { user } = useAuth();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const router = useRouter();

  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  const [permissions, setPermissions] = useState<IPermissionModule[]>([]);

  const handlePermissionsChange = (permissions: number[]) => {
    setSelectedPermissions(permissions);
  };

  const handleSubmit = async (data: FieldValues) => {
    setIsLoading(true);

    if (selectedPermissions.length === 0) {
      Toast('error', t('Selecione pelo menos uma permissão'));
      setIsLoading(false);
      return;
    }

    const formData = {
      name: data.name,
      permissions: selectedPermissions,
    };

    const [_, error] = await handleErrorAsync(async () => {
      const data = api.post<IEditGroup>(`/auth/groups/`, formData);

      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Perfil de acesso criado com sucesso!'));
    router.push(ROUTES.settings.access_profiles.index);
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
  };

  useEffect(() => {
    if (!user) return;

    if (hasFullPermissions(user) || hasPermission(user, 'add_group')) {
      handleGetPermissions();
    } else {
      Toast('error', t('Você não tem autorização para acessar essa página'));
      router.push(ROUTES.settings.access_profiles.index);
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
          <Link href={ROUTES.settings.access_profiles.index}>
            {t('Perfis de acesso')}
          </Link>
          <Typography fontSize={12} color="#808080">
            {t('Novo perfil de acesso')}
          </Typography>
        </Breadcrumbs>
      )}
      <CustomForm
        onSubmit={handleSubmit}
        defaultValues={{ name: '', permissions: [] }}
        resolver={zodResolver(accessProfileSchema)}
      >
        {({ formState: { isSubmitting } }) => (
          <Box
            sx={{
              position: 'relative',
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
                  href={ROUTES.settings.access_profiles.index}
                  sx={{ position: 'absolute', left: 0 }}
                >
                  <KeyboardBackspace />
                </IconButton>
              )}
              <Typography variant="h6">{t('Novo perfil de acesso')}</Typography>
            </Box>

            <Box
              sx={{ display: 'flex', flexDirection: 'column', gap: 4, mt: 1 }}
            >
              <CustomTextField
                name="name"
                label={t('Perfil de acesso')}
                sx={{ maxWidth: { xs: '100%', md: '50%' } }}
              />
              <Permissions
                permissions={permissions}
                onPermissionsChange={handlePermissionsChange}
              />
              {!mdDown && (
                <Button
                  variant="contained"
                  type="submit"
                  fullWidth={mdDown}
                  sx={{
                    textTransform: 'none',
                    width: '103px',
                    right: 0,
                    top: 0,
                    position: 'absolute',
                  }}
                  loading={isSubmitting}
                >
                  {t('Salvar')}
                </Button>
              )}
              {mdDown && (
                <Box
                  sx={{
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    p: 2,
                    bgcolor: 'background.paper',
                    boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
                  }}
                >
                  <Button
                    variant="contained"
                    type="submit"
                    fullWidth={mdDown}
                    sx={{
                      textTransform: 'none',
                      width: '100%',
                    }}
                    loading={isSubmitting}
                  >
                    {t('Salvar')}
                  </Button>
                </Box>
              )}
            </Box>
          </Box>
        )}
      </CustomForm>
    </Box>
  );
}
