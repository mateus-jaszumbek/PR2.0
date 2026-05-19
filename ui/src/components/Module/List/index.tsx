'use client';

import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import { ModuleCard } from '@/components/Module/List/Card';
import { ModuleDataGrid } from '@/components/Module/List/DataGrid';
import { useAuth } from '@/contexts/AuthContext';
import { ModuleType } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { IModule } from '@/types/api/module';
import { ROUTES } from '@/utils/constants';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import { AddCircle } from '@mui/icons-material';
import { Box, Typography, useMediaQuery } from '@mui/material';

interface IModuleListProps {
  list: IModule[];
  onClickRow?: (row: IModule) => void;
  moduleType: ModuleType;
}

const ModuleList = ({ list, moduleType }: IModuleListProps) => {
  const { user } = useAuth();
  const router = useRouter();
  const { t } = useTranslation();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const permissionMapping = {
    analysis: 'analysis',
    contracts: 'contracts',
    customer: 'customer',
  } as const;

  const routeMapping = {
    analysis: ROUTES.analysis.edit,
    contracts: ROUTES.contracts.edit,
    customer: ROUTES.customers.edit,
  } as const;

  const textMapping = {
    analysis: t('análises'),
    contracts: t('contratos'),
    customer: t('clientes'),
  };

  const handleClickRow = (row: IModule) => {
    if (!user) return;

    const fullPermission = hasFullPermissions(user);
    const permissionName = `change_${permissionMapping[moduleType]}` as const;
    const specificPermission = hasPermission(user, permissionName);

    if (!fullPermission && !specificPermission) {
      const message = t(`Você não tem permissão para editar {{module}}`, {
        module: textMapping[moduleType],
      });
      Toast('error', message);
      return;
    }

    router.push(`${routeMapping[moduleType]}/?id=${row.id}`);
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      height="100%"
      width="100%"
      gap={2}
    >
      {mdUp && (
        <ModuleDataGrid
          moduleType={moduleType}
          module={list}
          onClickRow={handleClickRow}
        />
      )}

      {!mdUp &&
        list.map((module) => (
          <ModuleCard
            key={module.id}
            module={module}
            moduleType={moduleType}
            onClickCard={handleClickRow}
          />
        ))}
    </Box>
  );
};

interface INumberTagProps {
  number: string;
}

export const NumberTag = ({ number }: INumberTagProps) => {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        backgroundColor: 'primary.light',
        borderRadius: '100px',
        px: 1.5,
        py: 0.5,
      }}
    >
      <AddCircle sx={{ fontSize: '18px', margin: 0 }} />
      <Typography variant="caption" sx={{ lineHeight: 0 }}>
        {number.trim().padStart(10, '0')}
      </Typography>
    </Box>
  );
};

export const ProgressBar = ({ progress }: { progress: number }) => {
  return (
    <Box
      role="progressbar"
      sx={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: 'fit-content',
        px: 1,
        py: 0.5,
        backgroundColor: '#F2F2F2',
        borderRadius: '100px',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          left: 0,
          width: `${progress}%`,
          height: '100%',
          backgroundColor: '#32CD3280',
        }}
      />
      <Typography variant="body2" sx={{ zIndex: 1, color: 'text.primary' }}>
        {progress}%
      </Typography>
    </Box>
  );
};

export const getWorkflowLabel = (
  workflowItem: { name: string; position: number } | null,
) => {
  if (!workflowItem) return '';
  return `${workflowItem.position} - ${workflowItem.name}`;
};

export default ModuleList;
