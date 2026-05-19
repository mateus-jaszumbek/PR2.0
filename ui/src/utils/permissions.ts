import { FieldValues, UseFormSetValue } from 'react-hook-form';

import { IGroup } from '@/types/api/groups';
import { IPermission, IPermissionModule } from '@/types/api/permissions';
import { IUser } from '@/types/api/users';

export type PermissionCodeName = keyof typeof codeNamePermissions;

export const codeNamePermissions = {
  change_user: 'Edit User',
  delete_user: 'Delete User',
  view_user: 'View User',
  add_user: 'Add User',
  add_companyinvite: 'Invite User',
  view_companyinvite: 'View User Invitation',
  change_companyinvite: 'Update User Invitation',
  delete_companyinvite: 'Delete User Invitation',
  add_group: 'Add Access Profile',
  change_group: 'Update Access Profile',
  delete_group: 'Delete Access Profile',
  change_company: 'Update Company',
  view_company: 'View Company',
  view_plan: 'View Company Plan',
  can_schedule_suspension: 'Suspend subscription',
  add_customer: 'Add Customer',
  change_customer: 'Update Customer',
  view_customer: 'View Customer',
  delete_customer: 'Delete Customer',
  add_companypartner: 'Add Partner',
  change_companypartner: 'Update Partner',
  view_companypartner: 'View Partner',
  delete_companypartner: 'Delete Partner',
  view_analysis: 'View Analysis',
  add_analysis: 'Add Analysis',
  change_analysis: 'Update Analysis',
  delete_analysis: 'Delete Analysis',
  view_contracts: 'View Contracts',
  add_contracts: 'Add Contracts',
  change_contracts: 'Update Contracts',
  delete_contracts: 'Delete Contracts',
};

export const handleClearUserFields = (
  permissions: IPermissionModule[],
  setValue: UseFormSetValue<FieldValues>,
  setSelectedPermissions: (value: number[]) => void,
  setHasAllSelectedPermissions: (value: string[]) => void,
) => {
  permissions
    ?.flatMap((module) => module.permissions)
    .forEach((permission) => {
      setValue(`permission-${permission.codename}`, false);
      setValue(`contentType-${permission?.content_type.name}`, false);
    });

  permissions.forEach((permission) => {
    setValue(`contentType-${permission?.id}`, false);
  });

  setValue('copy_user_id', 0);
  setSelectedPermissions([]);
  setHasAllSelectedPermissions([]);
};

interface GroupedPermissions {
  [key: string]: IPermission[];
}

export const groupPermissionsByContentType = (
  permission: IPermissionModule,
): GroupedPermissions => {
  const summaryPermissions = permission.permissions.filter(
    (permission) => permission.content_type,
  );

  return summaryPermissions.reduce(
    (acc: GroupedPermissions, curr: IPermission) => {
      const contentType = curr.content_type.name;
      if (!acc[contentType]) {
        acc[contentType] = [];
      }
      acc[contentType].push(curr);
      return acc;
    },
    {} as GroupedPermissions,
  );
};

export const handleVerifyAllSelectedPermission = (
  permissions: IPermissionModule[],
  allPermissions: IPermission[],
  setValue: UseFormSetValue<FieldValues>,
  permissionsGroupDataArray: IGroup[] | null,
): string[] => {
  const foundKeys: string[] = [];
  const previousContentTypes = new Set<string>();

  // Get all previously selected content types
  permissions?.forEach((permission) => {
    permission.permissions.forEach((perm) => {
      previousContentTypes.add(perm.content_type.name);
    });
  });

  const currentContentTypes = new Set<string>();

  permissions?.forEach((permission) => {
    const groupedPermissions = groupPermissionsByContentType(permission);

    permissionsGroupDataArray?.forEach((group) => {
      group.permissions.forEach((groupPermission) => {
        const contentTypeName = groupPermission.content_type.name;
        currentContentTypes.add(contentTypeName);

        if (groupedPermissions[contentTypeName]) {
          const allPermissionCodenames = new Set(
            allPermissions.map((perm) => perm.codename),
          );

          const hasAllPermissions = groupedPermissions[contentTypeName].every(
            (perm) => allPermissionCodenames.has(perm.codename),
          );

          if (hasAllPermissions) {
            setValue(`contentType-${contentTypeName}`, true);
            foundKeys.push(contentTypeName);
          }
        }
      });
    });
  });

  // Set contentType to false if it is not in the current permissionsGroupDataArray
  previousContentTypes.forEach((contentTypeName) => {
    if (!currentContentTypes.has(contentTypeName)) {
      setValue(`contentType-${contentTypeName}`, false);
    }
  });

  return foundKeys;
};

export const hasFullPermissions = (user: IUser) => {
  return user?.is_seller || user?.is_staff || user?.is_superuser;
};

export const hasPermission = (user: IUser, codeName: PermissionCodeName) => {
  const userPermissions = user.user_permissions.map((perm) => perm.codename);
  const userGroupsPermissions = user.groups.flatMap((group) =>
    group.permissions.map((perm) => perm.codename),
  );
  const anyPermissions = [...userPermissions, ...userGroupsPermissions];

  return codeName
    ? anyPermissions.includes(codeName) || user?.membership.is_admin
    : false;
};
