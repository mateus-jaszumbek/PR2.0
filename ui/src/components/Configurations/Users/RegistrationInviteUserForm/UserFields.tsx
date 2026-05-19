'use client';
import {
  Dispatch,
  SetStateAction,
  SyntheticEvent,
  useLayoutEffect,
  useState,
} from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import Permissions from '@/components/Configurations/Permissions';
import RadioButtons from '@/components/Configurations/Users/RegistrationInviteUserForm/RadioButtons';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { IGroup, IGroups } from '@/types/api/groups';
import { IPermission, IPermissionModule } from '@/types/api/permissions';
import { IUser } from '@/types/api/users';
import { withCustomBRCellPhoneOnlyCountry } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import {
  groupPermissionsByContentType,
  handleClearUserFields,
  handleVerifyAllSelectedPermission,
  hasFullPermissions,
  hasPermission,
} from '@/utils/permissions';
import { CheckBox, CheckBoxOutlineBlank } from '@mui/icons-material';
import {
  Autocomplete,
  Checkbox,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { Box } from '@mui/material';

interface UserProps {
  initialUserEdit?: IUser;
  permissions: IPermissionModule[];
  selectedPermissionGroup: IPermission[];
  selectedPermissions: number[];
  selectedInitialUserEdit?: IUser;
  setSelectedPermissions: Dispatch<SetStateAction<number[]>>;
  setSelectedPermissionGroup: Dispatch<SetStateAction<IPermission[]>>;
  setNewUserSelected?: Dispatch<SetStateAction<IUser | null>>;
  newUserSelected?: IUser | null;
  isInviteUser?: boolean;
}

export function UserFields({
  initialUserEdit,
  permissions,
  selectedPermissionGroup,
  selectedPermissions,
  selectedInitialUserEdit,
  setSelectedPermissions,
  setSelectedPermissionGroup,
  setNewUserSelected,
  newUserSelected,
  isInviteUser,
}: UserProps) {
  const { watch, setValue } = useFormContext();

  const { t } = useTranslation();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const { user } = useAuth();
  const { setIsLoading } = useLoading();

  const [listUsersData, setListUsersData] = useState<IUser[]>([]);

  const [copyUserPermissionsData, setCopyUserPermissionsData] = useState<
    IUser[]
  >([]);

  const [groupsAccess, setGroupsAccess] = useState<IGroups[]>([]);

  const [hasAllSelectedPermissions, setHasAllSelectedPermissions] = useState<
    string[]
  >([]);

  const isTypeAdmin = watch('is_admin');

  const handlePermissionsChange = (permissions: number[]) => {
    setSelectedPermissions(permissions);
  };

  const handleClearUserData = () => {
    handleClearUserFields(
      permissions,
      setValue,
      setSelectedPermissions,
      setHasAllSelectedPermissions,
    );
  };

  const handleVerifyPermissionsToActivateMasterKey = () => {
    // Check that all permissions are selected and update the master key
    permissions?.forEach((permission) => {
      const groupedPermissions = groupPermissionsByContentType(permission);
      const allGroupsSelected = Object.entries(groupedPermissions).every(
        ([_, permissionsGroups]) => {
          return permissionsGroups.every((perm) =>
            watch(`permission-${perm.codename}`),
          );
        },
      );

      setValue(`contentType-${permission.id}`, allGroupsSelected);
    });
  };

  const handleGetAccessProfiles = async () => {
    const [groupsAccess, groupsAccessError] = await handleErrorAsync(
      async () => {
        const { data } = await api.get<IGroups[]>(`/auth/groups/`);
        return data;
      },
    );

    if (groupsAccessError) {
      Toast('error', groupsAccessError.message);
      return;
    }

    setGroupsAccess(groupsAccess);
  };

  const handleGetEditUser = async (
    userId: number | null,
    isChangeSelectUser?: boolean,
  ) => {
    setIsLoading(true, { overlayScreen: true });
    const [user, usersError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IUser>(`/auth/users/${userId}/`);
      return data;
    }).finally(() => setIsLoading(false));

    if (usersError) {
      Toast('error', usersError.message);
      return;
    }

    if (isChangeSelectUser) {
      setNewUserSelected && setNewUserSelected(user);
    }

    return user;
  };

  const handleGetUsers = async () => {
    const [data, usersError] = await handleErrorAsync(
      async () => {
        const { data } = await api.get<IUser[]>('/auth/users/');
        return data;
      },
      {
        biddenMessage: t(
          'Você não tem autorização para copiar permissões de usuário cadastrado',
        ),
      },
    );

    if (usersError) {
      Toast('error', usersError.message);
      return;
    }

    const removeLoggedInUser = data.filter((newListUsers) => {
      return newListUsers.id !== user?.id;
    });

    const removeSelectedUser = data.filter((newListUsers) => {
      return (
        newListUsers.id !== initialUserEdit?.id &&
        !newListUsers.membership.is_admin
      );
    });

    setListUsersData(removeLoggedInUser);
    setCopyUserPermissionsData(removeSelectedUser);
  };

  const handleGetGroup = async (groupIds: number[]) => {
    setIsLoading(true);
    const permissionsGroupDataArray = await Promise.all(
      groupIds.map(async (groupId) => {
        const [permissionsGroupData, permissionsGroupDataError] =
          await handleErrorAsync(async () => {
            const { data } = await api.get<IGroup>(`/auth/groups/${groupId}/`);
            return data;
          });

        if (permissionsGroupDataError) {
          Toast('error', permissionsGroupDataError.message);
          setIsLoading(false);
          return null;
        }
        return permissionsGroupData;
      }),
    );
    setIsLoading(false);
    return permissionsGroupDataArray;
  };

  const handleChangeSelectUser = async (event: SelectChangeEvent<number>) => {
    const userId = event.target.value as number;

    setValue('user_id', userId);

    const newUserSelectedData = await handleGetEditUser(userId, true);

    if (newUserSelectedData) {
      handleClearUserData();

      setValue(
        'groups',
        newUserSelectedData.groups.map((group) => group.id),
      );

      const groupIds: number[] = newUserSelectedData.groups.map(
        (group) => group.id,
      );

      const permissionsGroupDataArray = await handleGetGroup(groupIds);

      const allPermissions = permissionsGroupDataArray
        .filter((group) => group !== null)
        .flatMap((group) => group!.permissions);

      setSelectedPermissionGroup(allPermissions);

      if (newUserSelectedData.user_permissions.length > 0) {
        newUserSelectedData.user_permissions.forEach((userPermission) => {
          setValue(`permission-${userPermission.codename}`, true);
        });
      }

      if (newUserSelectedData.groups.length > 0) {
        newUserSelectedData.groups.forEach((group) => {
          group.permissions.forEach((permission) => {
            setValue(`permission-${permission.codename}`, true);
          });
        });
      }
    }

    const filterSelectedUser = listUsersData.filter(
      (user) => user.id !== userId && !user.membership.is_admin,
    );

    setCopyUserPermissionsData(filterSelectedUser);
    setValue('copy_user_id', 0);
  };

  const handleAutocompleteChange = async (
    _: SyntheticEvent<Element, Event>,
    groups: IGroups[],
  ) => {
    const groupIds = groups.map((group) => group.id);
    setValue('groups', groupIds);

    if (groupIds.length > 0) {
      const permissionsGroupDataArray = await handleGetGroup(groupIds);

      const allPermissions = permissionsGroupDataArray
        .filter((group) => group !== null)
        .flatMap((group) => group!.permissions);

      setSelectedPermissionGroup(allPermissions);

      // Set the permissions from the selected groups
      allPermissions.forEach((permission) => {
        setValue(`permission-${permission.codename}`, true);
      });

      const validPermissionsGroupDataArray = permissionsGroupDataArray.filter(
        (group): group is IGroup => group !== null,
      );

      const allSelectedPermissions = handleVerifyAllSelectedPermission(
        permissions!,
        allPermissions,
        setValue,
        validPermissionsGroupDataArray.length > 0
          ? validPermissionsGroupDataArray
          : null,
      );

      setHasAllSelectedPermissions(allSelectedPermissions);

      // Remove permissions that are not in the selected groups or filteredPermissionIds
      const allPermissionCodenames = new Set(
        allPermissions.map((permission) => permission.codename),
      );

      const filteredPermissionIds = selectedPermissions.filter(
        (id) => !selectedPermissionGroup.some((perm) => perm.id === id),
      );

      const filteredInitialPermissionIds =
        initialUserEdit?.user_permissions.map(
          (userPermission) => userPermission.id,
        );

      permissions
        ?.flatMap((module) => module.permissions)
        .forEach((permission) => {
          if (
            !allPermissionCodenames.has(permission.codename) &&
            !filteredPermissionIds.includes(permission.id) &&
            (selectedPermissions.length > 0 ||
              !filteredInitialPermissionIds?.includes(permission.id))
          ) {
            setValue(`permission-${permission.codename}`, false);
          }
        });

      handleVerifyPermissionsToActivateMasterKey();
    } else {
      // Uncheck all permissions if no group is selected
      handleClearUserData();
      setSelectedPermissionGroup([]);
    }
  };

  const handleCopyUserPermissions = async (idSelected: number) => {
    if (idSelected === 0) {
      setValue('groups', []);
      handleClearUserData();
      return;
    }

    const newUserSelectedData = await handleGetEditUser(idSelected);

    if (newUserSelectedData) {
      handleClearUserData();

      setValue(
        'groups',
        newUserSelectedData.groups.map((group) => group.id),
      );
      setValue('copy_user_id', idSelected);

      const groupIds: number[] = newUserSelectedData.groups.map(
        (group) => group.id,
      );

      const permissionsGroupDataArray = await handleGetGroup(groupIds);

      const allPermissions = permissionsGroupDataArray
        .filter((group) => group !== null)
        .flatMap((group) => group!.permissions);

      setSelectedPermissionGroup(allPermissions);

      if (newUserSelectedData.user_permissions.length > 0) {
        newUserSelectedData.user_permissions.forEach((userPermission) => {
          setValue(`permission-${userPermission.codename}`, true);
        });
      }

      if (newUserSelectedData.groups.length > 0) {
        newUserSelectedData.groups.forEach((group) => {
          group.permissions.forEach((permission) => {
            setValue(`permission-${permission.codename}`, true);
          });
        });
      }

      handleVerifyPermissionsToActivateMasterKey();

      handlePermissionsChange(
        newUserSelectedData.user_permissions.map((perm) => perm.id),
      );
    }
  };

  useLayoutEffect(() => {
    if (user) {
      if (hasFullPermissions(user) || hasPermission(user, 'view_user')) {
        handleGetUsers();
      }
      handleGetAccessProfiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user) return;

  return (
    <>
      {isInviteUser ? (
        <Box
          display={'flex'}
          flexDirection={mdDown ? 'column' : 'row'}
          alignItems={'center'}
          justifyContent={'center'}
          width={'100%'}
          gap={4}
        >
          <CustomTextField name="name" label={t('Nome do usuário')} fullWidth />
          <CustomTextField name="email" label={t('E-mail')} fullWidth />
          <CustomFormPhoneInput
            name="phone"
            label={t('Celular')}
            fullWidth
            countries={withCustomBRCellPhoneOnlyCountry}
          />
        </Box>
      ) : (
        <FormControl
          variant="standard"
          sx={{ width: { xs: '100%', md: '50%' } }}
        >
          <InputLabel id="select-user">{t('Usuário')}</InputLabel>
          <Select
            name="user_id"
            labelId="select-user"
            value={newUserSelected?.id || initialUserEdit?.id}
            onChange={handleChangeSelectUser}
          >
            {listUsersData.length === 0 ? (
              <MenuItem key={initialUserEdit?.id} value={initialUserEdit?.id}>
                {initialUserEdit?.name}
              </MenuItem>
            ) : (
              listUsersData.map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.name}
                </MenuItem>
              ))
            )}
          </Select>
        </FormControl>
      )}

      <RadioButtons
        selectedUserEdit={
          initialUserEdit && !newUserSelected
            ? initialUserEdit
            : newUserSelected
        }
        permissions={permissions}
        setSelectedPermissions={setSelectedPermissions}
        setHasAllSelectedPermissions={setHasAllSelectedPermissions}
      />

      <Box
        display="flex"
        flexDirection={{ xs: 'column', md: 'row' }}
        gap={{ xs: 5, md: 3 }}
      >
        <Box width={{ xs: '100%', md: '50%' }}>
          <Typography variant="h6">
            {t('Copiar permissões de usuário cadastrado')}
          </Typography>
          <FormControl variant="standard" sx={{ width: '100%' }}>
            <InputLabel id="select-user">
              {t('Copiar permissões de usuário cadastrado')}
            </InputLabel>
            <Select
              labelId="select-copy-permission"
              name="copy_user_id"
              value={watch('copy_user_id') || ''}
              onChange={(event) => {
                const idSelected = event.target.value as number;

                handleCopyUserPermissions(idSelected);
              }}
              disabled={
                isTypeAdmin ||
                (!isTypeAdmin &&
                  !hasFullPermissions(user) &&
                  !hasPermission(user, 'view_user'))
              }
            >
              <MenuItem value={0}>{t('Nenhum')}</MenuItem>
              {copyUserPermissionsData.map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.name}
                </MenuItem>
              ))}
            </Select>
            {!isTypeAdmin &&
              !hasFullPermissions(user) &&
              !hasPermission(user, 'view_user') && (
                <FormHelperText>
                  {t('Você não tem autorização para visualizar os usuários')}
                </FormHelperText>
              )}
          </FormControl>
        </Box>
        <Box width={{ xs: '100%', md: '50%' }}>
          <Typography variant="h6" marginBottom={{ xs: 1, md: 2 }}>
            {t('Vincular usuário ao perfil de acesso')}
          </Typography>
          <Autocomplete
            disabled={isTypeAdmin}
            multiple
            options={groupsAccess}
            value={groupsAccess.filter((group) =>
              watch('groups')?.includes(group.id),
            )}
            sx={{
              '.MuiAutocomplete-tag': {
                margin: 0,
              },
              '.MuiChip-root': {
                height: '26px',
              },
            }}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <CustomTextField {...params} name="groups" />
            )}
            renderOption={(props, option, { selected }) => {
              const { key, ...optionProps } = props;
              return (
                <li key={key} {...optionProps}>
                  <Checkbox
                    icon={<CheckBoxOutlineBlank fontSize="small" />}
                    checkedIcon={<CheckBox fontSize="small" />}
                    style={{ marginRight: 8 }}
                    checked={selected}
                  />
                  {option.name}
                </li>
              );
            }}
            disableCloseOnSelect
            disablePortal
            autoHighlight
            fullWidth
            onChange={handleAutocompleteChange}
          />
        </Box>
      </Box>
      <Permissions
        permissions={permissions}
        selectedInitialUserEdit={selectedInitialUserEdit}
        newUserSelected={newUserSelected}
        onPermissionsChange={handlePermissionsChange}
        hasDisabledSwitch={watch('groups').length > 0}
        nameDisableModuleSwitch={hasAllSelectedPermissions}
        selectedPermissionGroup={selectedPermissionGroup}
        disabledPermissions={
          watch('groups').length === 0
            ? undefined
            : selectedPermissionGroup.length > 0
              ? selectedPermissionGroup.flatMap((group) => group.codename)
              : selectedInitialUserEdit?.groups.flatMap((group) =>
                  group.permissions.map((permission) => permission.codename),
                )
        }
      />
    </>
  );
}
