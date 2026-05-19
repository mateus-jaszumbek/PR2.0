'use client';

import { SyntheticEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import ResponsibleUserBaseCard from '@/components/Module/Form/Tabs/BaseData/ResponsibleUsers/BaseCard';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModuleResponsibleUser } from '@/types/api/module';
import { IUser } from '@/types/api/users';
import { handleErrorAsync } from '@/utils/handlers';
import { ExpandMore } from '@mui/icons-material';
import { Autocomplete, Box, CircularProgress, TextField } from '@mui/material';

interface IAddResponsibleUserProps {
  onAddResponsibleUser: (responsibleUser: IModuleResponsibleUser) => void;
  onClose?: () => void;
  count: number;
}

const AddResponsibleUser = (props: IAddResponsibleUserProps) => {
  const { count, onAddResponsibleUser, onClose } = props;

  const { t } = useTranslation();
  const { module } = useModulesForm();

  const [open, setOpen] = useState(false);
  const [usersList, setUsersList] = useState<IUser[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const paperShadow = {
    boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3) !important',
  };

  const handleChange = (_: SyntheticEvent, value: IUser | null) => {
    if (!value) return;

    const { id, name, phone, email } = value;
    onAddResponsibleUser({ id, name, phone, email });
  };

  const inputProps = {
    disableUnderline: true,
    sx: { fontSize: '16px', mt: 1 },
  };

  const slotProps = {
    popper: { sx: { ...paperShadow } },
    popupIndicator: { sx: { mr: 1 } },
  };

  const handleOpenAutocomplete = async () => {
    setOpen(true);

    if (isLoading || usersList.length > 0) return;
    setIsLoading(true);
    const [users, error] = await handleErrorAsync(
      async () => {
        const { data } = await api.get<IUser[]>('/auth/users/');
        return data;
      },
      {
        biddenMessage: t(
          'Você não tem autorização para visualizar a lista de usuários',
        ),
      },
    ).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setUsersList(users);
  };

  const getOptionDisabled = (user: IUser) => {
    const isAlreadySelected = !!module?.responsible_users?.some(
      ({ id }) => id === user.id,
    );
    return isAlreadySelected;
  };

  return (
    <Autocomplete
      open={open}
      onOpen={handleOpenAutocomplete}
      onClose={() => setOpen(false)}
      options={!isLoading ? usersList : []}
      noOptionsText={t('Nenhum resultado encontrado')}
      loading={isLoading}
      loadingText={<CustomLoading />}
      onChange={handleChange}
      getOptionLabel={(option) => option.name}
      getOptionDisabled={getOptionDisabled}
      popupIcon={<ExpandMore />}
      slotProps={slotProps}
      renderInput={(params) => (
        <ResponsibleUserBaseCard
          responsibleUser={null}
          hiddenInfo={open}
          count={count}
          onDelete={onClose}
        >
          <TextField
            {...params}
            placeholder={t('Indefinido(a)')}
            variant="standard"
            slotProps={{ input: { ...params.InputProps, ...inputProps } }}
          />
        </ResponsibleUserBaseCard>
      )}
    />
  );
};

function CustomLoading() {
  return (
    <Box display="flex" justifyContent="center">
      <CircularProgress size={20} sx={{ m: '0 auto' }} />
    </Box>
  );
}

export default AddResponsibleUser;
