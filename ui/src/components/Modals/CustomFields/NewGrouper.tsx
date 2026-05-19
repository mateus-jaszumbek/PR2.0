import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { FieldValues, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import {
  DynamicFieldGroup,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { handleErrorAsync } from '@/utils/handlers';
import { newGrouperSchema } from '@/validators/newGrouper';
import { zodResolver } from '@hookform/resolvers/zod';
import { Close } from '@mui/icons-material';
import {
  Box,
  Button,
  Divider,
  IconButton,
  MenuItem,
  Modal,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface FilterClientsProps {
  open: boolean;
  handleClose: () => void;
  editGrouper: DynamicFieldGroup | null;
  dynamicTabs: DynamicFieldTab[];
  setDynamicTabs: Dispatch<SetStateAction<DynamicFieldTab[]>>;
}

interface NewGrouperFromProps {
  isSubmitting: boolean;
  dynamicTabs: DynamicFieldTab[];
  setSelectOptionsGrouper: Dispatch<SetStateAction<DynamicFieldGroup | null>>;
  selectOptionsGrouper: DynamicFieldGroup | null;
  editGrouper: DynamicFieldGroup | null;
  open: boolean;
}

export default function NewGrouper({
  open,
  handleClose,
  editGrouper,
  dynamicTabs,
  setDynamicTabs,
}: FilterClientsProps) {
  const { t } = useTranslation();

  const { setIsLoading } = useLoading();

  const [selectOptionsGrouper, setSelectOptionsGrouper] =
    useState<DynamicFieldGroup | null>(null);

  const defaultValues = {
    name: editGrouper?.name || '',
    tab: editGrouper?.tab || dynamicTabs[0]?.id || 0,
    position:
      editGrouper?.position || (dynamicTabs[0]?.groups?.length || 0) + 1,
  };

  const handleSubmitForm = async (fieldValues: FieldValues) => {
    setIsLoading(true);
    if (selectOptionsGrouper) {
      const grouperId = selectOptionsGrouper?.id || editGrouper?.id;
      const originalTab = dynamicTabs.find(
        (tab) => tab.id === selectOptionsGrouper.tab,
      );
      const originalGroup = originalTab?.groups.find((g) => g.id === grouperId);
      const originalPosition = originalGroup?.position;
      const positionChanged =
        fieldValues.position !== originalPosition ||
        fieldValues.tab !== selectOptionsGrouper.tab;
      const nameChanged = fieldValues.name !== originalGroup?.name;

      if (positionChanged) {
        setDynamicTabs((prevTabs) => {
          const updatedTabs = prevTabs.map((tab) => {
            if (tab.id === fieldValues.tab) {
              let groups = [...tab.groups];
              groups = groups.filter((g) => g.id !== grouperId);
              const updatedGroup = {
                ...selectOptionsGrouper,
                ...fieldValues,
                id: grouperId!,
                name: fieldValues.name,
                tab: fieldValues.tab,
              };
              groups.splice(fieldValues.position - 1, 0, updatedGroup);
              const updatedGroups = groups.map((group, index) => ({
                ...group,
                position: index + 1,
              }));
              const bulkPayload = updatedGroups.map((group) => ({
                id: group.id,
                tab: group.tab,
                position: group.position,
              }));
              api.put('/api/dynamic_field_groups/bulk/', bulkPayload);
              return {
                ...tab,
                groups: updatedGroups,
              };
            }
            if (
              tab.id === selectOptionsGrouper.tab &&
              tab.id !== fieldValues.tab
            ) {
              return {
                ...tab,
                groups: tab.groups.filter((g) => g.id !== grouperId),
              };
            }
            return tab;
          });
          return updatedTabs;
        });
        if (nameChanged) {
          await api.put(`/api/dynamic_field_groups/${grouperId}`, fieldValues);
        }
        Toast('success', t('Agrupador atualizado com sucesso!'));
      } else {
        const [updateResponse, updateError] = await handleErrorAsync(
          async () => {
            return await api.put(
              `/api/dynamic_field_groups/${grouperId}`,
              fieldValues,
            );
          },
        );
        if (updateError) {
          Toast('error', updateError.message);
          setIsLoading(false);
          return;
        }
        setDynamicTabs((prevTabs) =>
          prevTabs.map((tab) => {
            if (tab.id === fieldValues.tab) {
              return {
                ...tab,
                groups: tab.groups.map((group) =>
                  group.id === grouperId
                    ? { ...group, name: updateResponse.data.name }
                    : group,
                ),
              };
            }
            return tab;
          }),
        );
        Toast('success', t('Agrupador atualizado com sucesso!'));
      }
    } else {
      const [newGrouper, newGrouperError] = await handleErrorAsync(async () => {
        return await api.post(`/api/dynamic_field_groups/`, fieldValues);
      });

      if (newGrouperError) {
        Toast('error', newGrouperError.message);
        setIsLoading(false);
        return;
      }

      setDynamicTabs((prevTabs) => {
        return prevTabs.map((tab) => {
          if (tab.id !== newGrouper.data.tab) return tab;

          const updatedGroups = [...tab.groups];
          updatedGroups.splice(fieldValues.position - 1, 0, {
            id: newGrouper.data.id,
            name: newGrouper.data.name,
            position: fieldValues.position,
            is_mandatory: newGrouper.data.is_mandatory,
            tab: newGrouper.data.tab,
            fields: [],
            company: newGrouper.data.company,
            template: newGrouper.data.template,
            creator: newGrouper.data.creator,
            created_at: newGrouper.data.created_at,
            updated_at: newGrouper.data.updated_at,
          });

          const reOrderedGroups = updatedGroups.map((group, idx) => ({
            ...group,
            position: idx + 1,
          }));

          const bulkPayload = reOrderedGroups.map((group) => ({
            id: group.id,
            tab: group.tab,
            position: group.position,
          }));
          api.put('/api/dynamic_field_groups/bulk/', bulkPayload);

          return {
            ...tab,
            groups: reOrderedGroups,
          };
        });
      });

      Toast('success', t('Agrupador criado com sucesso!'));
    }

    setIsLoading(false);
    handleClose();
  };

  useEffect(() => {
    if (editGrouper) {
      setSelectOptionsGrouper(editGrouper);
    }
  }, [editGrouper]);

  return (
    <Modal open={open} onClose={handleClose}>
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '100%', md: 900 },
          bgcolor: 'background.paper',
          boxShadow: 24,
          borderRadius: { xs: 0, md: '28px' },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px',
            width: '100%',
          }}
        >
          <Typography sx={{ fontSize: '20px', fontWeight: 'medium' }}>
            {selectOptionsGrouper ? t('Editar agrupador') : t('Novo agrupador')}
          </Typography>
          <IconButton sx={{ p: 0 }} color="inherit" onClick={handleClose}>
            <Close />
          </IconButton>
        </Box>
        <Divider />
        <CustomForm
          onSubmit={handleSubmitForm}
          defaultValues={defaultValues}
          resolver={zodResolver(newGrouperSchema)}
          display="flex"
          flexDirection="column"
          flex={1}
          gap={2}
          sx={{
            width: '100%',
            padding: '24px',
          }}
        >
          {({ formState: { isSubmitting } }) => (
            <NewGrouperForm
              isSubmitting={isSubmitting}
              dynamicTabs={dynamicTabs}
              setSelectOptionsGrouper={setSelectOptionsGrouper}
              selectOptionsGrouper={selectOptionsGrouper}
              editGrouper={editGrouper}
              open={open}
            />
          )}
        </CustomForm>
      </Box>
    </Modal>
  );
}

const NewGrouperForm = ({
  isSubmitting,
  dynamicTabs,
  setSelectOptionsGrouper,
  selectOptionsGrouper,
  editGrouper,
  open,
}: NewGrouperFromProps) => {
  const { t } = useTranslation();
  const { watch, setValue } = useFormContext();

  const listTab = dynamicTabs
    .filter(({ name, is_mandatory }) => {
      if (is_mandatory) return false;
      return name !== 'Documentos';
    })
    .map((tab) => ({ value: tab.id, label: tab.name }));

  const grouperOptions = dynamicTabs.flatMap((tab) =>
    tab.groups.map((group, index) => ({
      id: group.id,
      name: group.name,
      tab: group.tab,
      position: index + 1,
      is_mandatory: group.is_mandatory,
      fields: group.fields || [],
      company: group.company,
      template: group.template,
      creator: group.creator,
      created_at: group.created_at,
      updated_at: group.updated_at,
    })),
  );

  const selectedTab = dynamicTabs.find(
    (tab) =>
      tab.id === watch('tab', editGrouper?.tab || dynamicTabs[0]?.id || 0),
  );
  const positionsLength = editGrouper
    ? selectedTab?.groups?.length || 1
    : (selectedTab?.groups?.length || 0) + 1;

  const listPosition = Array.from({ length: positionsLength }, (_, index) => ({
    value: index + 1,
    label: `${index + 1}`,
  }));

  const handleSelectOptionsGrouper = (value: DynamicFieldGroup) => {
    setSelectOptionsGrouper(value);
    setValue('name', value.name);
    setValue('tab', value.tab);
    setValue('position', value.position);
  };

  useEffect(() => {
    if (open && !editGrouper) {
      setSelectOptionsGrouper(null);
      setValue('name', '');
      setValue('tab', 0);
      setValue('position', 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Grid
      container
      columns={12}
      spacing={2}
      sx={{
        maxHeight: 600,
        height: 600,
        overflowY: 'auto',
      }}
    >
      <Grid size={4} sx={{ padding: '24px' }}>
        <Typography color="primary" fontWeight="medium" variant="subtitle1">
          {t('Agrupadores atuais')}
        </Typography>
        <Box
          display="flex"
          flexDirection="column"
          gap={2}
          sx={{ marginTop: '16px' }}
        >
          {grouperOptions.map((option) => {
            return (
              <Button
                key={option.id}
                variant="outlined"
                onClick={() => handleSelectOptionsGrouper(option)}
                fullWidth
                sx={{
                  textTransform: 'none',
                  ...(selectOptionsGrouper?.id !== option.id && {
                    color: 'text.secondary',
                    borderColor: '#e7e7e7',
                  }),
                }}
              >
                {t(option.name)}
              </Button>
            );
          })}
        </Box>
      </Grid>
      <Grid size={8}>
        <Box display="flex" flexDirection="column" gap={4}>
          <Box>
            <Typography color="primary" fontWeight="medium" variant="subtitle1">
              {t('Configurações do agrupador')}
            </Typography>
            <CustomTextField
              label="Nome do agrupador"
              name="name"
              fullWidth
              required
            />
          </Box>
          <Box display="flex" justifyContent="space-between" gap={4}>
            <Box width="100%">
              <Typography
                color="primary"
                fontWeight="medium"
                variant="subtitle1"
              >
                {t('Qual aba pertence?')}
              </Typography>
              <CustomSelect
                name="tab"
                label={t('Selecione')}
                required
                fullWidth
                sx={{ '.MuiSelect-select': { maxWidth: '240px' } }}
              >
                {listTab.map((tab) => (
                  <MenuItem key={tab.value} value={tab.value}>
                    {tab.label}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Box>
            <Box width="100%">
              <Typography
                color="primary"
                fontWeight="medium"
                variant="subtitle1"
              >
                {t('Posição do agrupador')}
              </Typography>
              <CustomSelect
                name="position"
                label={t('Selecione')}
                required
                fullWidth
                sx={{
                  '.MuiSelect-select': {
                    maxWidth: '240px',
                  },
                }}
              >
                {listPosition.map((position) => (
                  <MenuItem key={position.value} value={position.value}>
                    {position.label}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Box>
          </Box>
        </Box>
        <Box
          sx={{
            position: 'absolute',
            bottom: 24,
            right: 24,
          }}
        >
          <Button
            type="submit"
            variant="contained"
            loading={isSubmitting}
            sx={{
              textTransform: 'none',
              minWidth: '190px',
            }}
          >
            {t('Salvar')}
          </Button>
        </Box>
      </Grid>
    </Grid>
  );
};
