'use client';
import { useEffect, useState } from 'react';
import { FieldValues, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import Permissions from '@/components/Configurations/Permissions';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { IEditGroup, IGroup } from '@/types/api/groups';
import { IPermissionModule } from '@/types/api/permissions';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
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

interface EditAccessProfileFormProps {
  setSelectedPermissions: (permissions: number[]) => void;
  selectedPermissions: number[];
}

export default function EditAccessProfile() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();

  const searchParams = useSearchParams();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  const accessProfileId = searchParams.get('idAccessProfile');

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
      const data = api.put<IEditGroup>(
        `/auth/groups/${accessProfileId}/`,
        formData,
      );

      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Perfil de acesso alterado com sucesso!'));
  };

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
            {t('Lista de perfis de acesso')}
          </Link>
          <Typography fontSize={12} color="#808080">
            {t('Perfil de acesso')}
          </Typography>
        </Breadcrumbs>
      )}
      <CustomForm
        onSubmit={handleSubmit}
        resolver={zodResolver(accessProfileSchema)}
        defaultValues={{ name: '', permissions: [] }}
      >
        <EditAccessProfileForm
          selectedPermissions={selectedPermissions}
          setSelectedPermissions={setSelectedPermissions}
        />
      </CustomForm>
    </Box>
  );
}

const EditAccessProfileForm: React.FC<EditAccessProfileFormProps> = ({
  setSelectedPermissions,
  selectedPermissions,
}) => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const {
    watch,
    setValue,
    formState: { isSubmitting },
  } = useFormContext();

  const [permissions, setPermissions] = useState<IPermissionModule[]>([]);

  const searchParams = useSearchParams();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const handlePermissionsChange = (permissions: number[]) => {
    setSelectedPermissions(permissions);
  };

  const handleGetPermissionAccessProfile = async (
    accessProfileId: number | null,
  ) => {
    setIsLoading(true);
    const [group, groupError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IGroup>(
        `/auth/groups/${accessProfileId}/`,
      );
      return data;
    }).finally(() => setIsLoading(false));

    if (groupError) {
      Toast('error', groupError.message);
      return;
    }

    const newPermissionMap: Record<string, number> = {};
    const groupPermissionIds: number[] = [];

    group.permissions.forEach((permission) => {
      setValue(`permission-${permission.codename}`, true);
      newPermissionMap[permission.codename] = permission.id;
      groupPermissionIds.push(permission.id);
    });

    setSelectedPermissions(groupPermissionIds);

    setValue('name', group.name);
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
    const accessProfileId = searchParams.get('idAccessProfile');
    if (accessProfileId) {
      handleGetPermissionAccessProfile(Number(accessProfileId));
      handleGetPermissions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        height: '100%',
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
        <Typography variant="h6">{t('Perfil de acesso')}</Typography>
      </Box>

      <CustomTextField
        name="name"
        label={t('Perfil de acesso')}
        sx={{ maxWidth: { xs: '100%', md: '50%' } }}
      />

      <Permissions
        permissions={permissions}
        onPermissionsChange={handlePermissionsChange}
        selectedPermissions={selectedPermissions}
      />

      {!mdDown && watch('name') && (
        <Button
          variant="contained"
          type="submit"
          sx={{
            textTransform: 'none',
            width: '103px',
            right: 0,
            top: 0,
            position: 'absolute',
          }}
          disabled={isSubmitting}
        >
          {t('Salvar')}
        </Button>
      )}
      {mdDown && watch('name') && (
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
  );
};
