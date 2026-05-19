'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import AddResponsibleUser from '@/components/Module/Form/Tabs/BaseData/ResponsibleUsers/Add';
import ResponsibleUserBaseCard from '@/components/Module/Form/Tabs/BaseData/ResponsibleUsers/BaseCard';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { IModuleResponsibleUser } from '@/types/api/module';
import { Add } from '@mui/icons-material';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';

const ModuleResponsibleUsers = () => {
  const { t } = useTranslation();

  const { module, updateModule } = useModulesForm();

  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));
  const [isAddingResponsibleUser, setIsAddingResponsibleUser] = useState(false);

  const hasResponsibleUsers = (module?.responsible_users?.length || 0) > 0;

  const handleRemoveResponsibleUser = (responsibleUserId: number) => {
    updateModule((prev) => {
      if (!prev) return prev;
      const responsibleUsersUpdated = prev.responsible_users?.filter(
        (r) => r.id !== responsibleUserId,
      );
      return { ...prev, responsible_users: responsibleUsersUpdated };
    });
  };

  const handleAddNewResponsibleUser = (
    newResponsibleUser: IModuleResponsibleUser,
  ) => {
    updateModule((prev) => {
      if (!prev) return { responsible_users: [newResponsibleUser] };
      const responsibleUsersUpdated = [
        ...(prev.responsible_users ?? []),
        newResponsibleUser,
      ];

      return { ...prev, responsible_users: responsibleUsersUpdated };
    });
    setIsAddingResponsibleUser(false);
  };

  const handleClose = hasResponsibleUsers
    ? () => setIsAddingResponsibleUser(false)
    : undefined;

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 0 } }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
          {t('Responsáveis')}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '50% 50%' },
            gap: 2,
            gridAutoRows: 'minmax(fit-content, auto)',
          }}
        >
          {module?.responsible_users?.map((user, i) => (
            <ResponsibleUserBaseCard
              key={user.id}
              count={i + 1}
              responsibleUser={user}
              onDelete={() => handleRemoveResponsibleUser(user.id)}
            >
              <Typography>{user.name}</Typography>
            </ResponsibleUserBaseCard>
          ))}

          {(!hasResponsibleUsers || isAddingResponsibleUser) && (
            <AddResponsibleUser
              onClose={handleClose}
              count={(module?.responsible_users?.length || 0) + 1}
              onAddResponsibleUser={handleAddNewResponsibleUser}
            />
          )}
        </Box>
      </Box>

      {hasResponsibleUsers && !isAddingResponsibleUser && (
        <Box display="flex" justifyContent={{ xs: 'center', sm: 'end' }}>
          <Button
            variant={smUp ? 'text' : 'outlined'}
            startIcon={<Add />}
            onClick={() => setIsAddingResponsibleUser(true)}
            fullWidth={!smUp}
          >
            {t('Responsável')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default ModuleResponsibleUsers;
