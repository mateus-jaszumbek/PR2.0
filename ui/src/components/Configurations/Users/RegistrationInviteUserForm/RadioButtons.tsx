'use client';
import {
  ChangeEvent,
  useState,
  useEffect,
  Dispatch,
  SetStateAction,
} from 'react';
import { useFormContext } from 'react-hook-form';

import CustomRadio from '@/components/ReactHookForm/CustomRadio';
import { IPermissionModule } from '@/types/api/permissions';
import { IUser } from '@/types/api/users';
import { handleClearUserFields } from '@/utils/permissions';
import { InfoOutlined } from '@mui/icons-material';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';

interface RadioButtonsProps {
  selectedUserEdit?: IUser | null;
  permissions: IPermissionModule[];
  setSelectedPermissions: Dispatch<SetStateAction<number[]>>;
  setHasAllSelectedPermissions: Dispatch<SetStateAction<string[]>>;
}

export default function RadioButtons({
  selectedUserEdit,
  permissions,
  setSelectedPermissions,
  setHasAllSelectedPermissions,
}: RadioButtonsProps) {
  const { watch, setValue } = useFormContext();

  const isAdminUser = selectedUserEdit?.membership.is_admin;

  const [openTooltips, setOpenTooltips] = useState<{ [key: string]: boolean }>(
    {},
  );
  const [selectedTypeUser, setSelectedTypeUser] = useState<boolean>(
    isAdminUser ?? false,
  );

  const isTypeUser = !selectedTypeUser;

  const handleTypeUserChange = (
    _: ChangeEvent<HTMLInputElement>,
    value: string,
  ) => {
    const booleanValue = value === 'true';
    setSelectedTypeUser(booleanValue);
    setValue('is_admin', booleanValue);
    setValue('groups', []);
    setValue('own_data_only', booleanValue);
    handleClearUserFields(
      permissions,
      setValue,
      setSelectedPermissions,
      setHasAllSelectedPermissions,
    );
  };

  const handleOpenTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: true }));
  };

  const handleCloseTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: false }));
  };

  useEffect(() => {
    if (selectedUserEdit) {
      const isAdmin = selectedUserEdit.membership.is_admin;
      setSelectedTypeUser(isAdmin);
      setValue('is_admin', isAdmin);
      setValue('own_data_only', selectedUserEdit.membership.own_data_only);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUserEdit]);

  return (
    <Box
      display="flex"
      flexDirection={{ xs: 'column', md: 'row' }}
      gap={{ xs: 5, md: 8 }}
    >
      <Box>
        <Box display="flex" alignItems="center" gap={1}>
          <Typography>Tipo de usuário</Typography>
          <Tooltip
            title={
              <>
                <Typography fontSize={12}>
                  <strong>Administrador</strong>: acesso total ao sistema.
                </Typography>
                <Typography fontSize={12}>
                  <strong>Usuário</strong>: acesso conforme permissões
                  liberadas.
                </Typography>
              </>
            }
            leaveTouchDelay={4000}
            open={openTooltips['typeUser'] || false}
            onOpen={() => handleOpenTooltip('typeUser')}
            onClose={() => handleCloseTooltip('typeUser')}
          >
            <IconButton
              size="small"
              sx={{ padding: '2px' }}
              onClick={() => handleOpenTooltip('typeUser')}
            >
              <InfoOutlined sx={{ fontSize: '18px', color: '#00A8F3' }} />
            </IconButton>
          </Tooltip>
        </Box>
        <CustomRadio
          name="is_admin"
          options={[
            { label: 'Administrador', value: true },
            { label: 'Usuário', value: false },
          ]}
          onChange={handleTypeUserChange}
          value={selectedTypeUser}
        />
      </Box>
      <Box>
        <Box display="flex" alignItems="center" gap={1}>
          <Typography>Visualizar dados</Typography>
          <Tooltip
            title={
              <>
                <Typography fontSize={12}>
                  <strong>Todos</strong>: terá acesso aos registros de todos os
                  usuários (clientes, empresas, análises e contratos).
                </Typography>
                <Typography fontSize={12}>
                  <strong>Somente deste usuário</strong>: terá acesso somente
                  aos seus próprios registros (clientes, empresas, análises e
                  contratos)
                </Typography>
              </>
            }
            leaveTouchDelay={4000}
            open={openTooltips['viewData'] || false}
            onOpen={() => handleOpenTooltip('viewData')}
            onClose={() => handleCloseTooltip('viewData')}
          >
            <IconButton
              size="small"
              sx={{ padding: '2px' }}
              onClick={() => handleOpenTooltip('viewData')}
            >
              <InfoOutlined sx={{ fontSize: '18px', color: '#00A8F3' }} />
            </IconButton>
          </Tooltip>
        </Box>
        <CustomRadio
          name="own_data_only"
          options={[
            { label: 'Todos', value: false },
            { label: 'Somente deste usuário', value: true },
          ]}
          defaultValue={watch('own_data_only')}
          disabled={!isTypeUser}
        />
      </Box>
    </Box>
  );
}
