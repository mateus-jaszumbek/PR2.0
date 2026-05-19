import { ChangeEvent, SyntheticEvent, useState } from 'react';
import { useFormContext } from 'react-hook-form';

import { IOSSwitch } from '@/components/IOSSwitch';
import { IPermission, IPermissionModule } from '@/types/api/permissions';
import { IUser } from '@/types/api/users';
import { groupPermissionsByContentType } from '@/utils/permissions';
import { ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from '@mui/material';

interface PermissionsProps {
  permissions: IPermissionModule[];
  selectedInitialUserEdit?: IUser;
  selectedPermissions?: number[];
  newUserSelected?: IUser | null;
  onPermissionsChange: (selectedPermissions: number[]) => void;
  hasDisabledSwitch?: boolean;
  nameDisableModuleSwitch?: string[];
  selectedPermissionGroup?: IPermission[];
  disabledPermissions?: string[];
}

export default function Permissions({
  permissions,
  selectedInitialUserEdit,
  selectedPermissions,
  newUserSelected,
  onPermissionsChange,
  hasDisabledSwitch,
  nameDisableModuleSwitch = [],
  selectedPermissionGroup,
  disabledPermissions = [],
}: PermissionsProps) {
  const { watch, setValue } = useFormContext();

  const isTypeAdmin = watch('is_admin');

  const initialExpandedState =
    permissions?.reduce(
      (acc, permission) => {
        acc[`module-${permission.id}`] = true;

        return acc;
      },
      {} as { [key: string]: boolean },
    ) || {};

  const initialExpandedSummaryState =
    permissions?.reduce(
      (acc, permission) => {
        const groupedPermissions = groupPermissionsByContentType(permission);
        Object.keys(groupedPermissions).forEach((module) => {
          acc[`module-${module}`] = true;
        });

        return acc;
      },
      {} as { [key: string]: boolean },
    ) || {};

  const [expandedAccordion, setExpandedAccordion] = useState<{
    [key: string]: boolean;
  }>({ ...initialExpandedState });

  const [expandedSummaryAccordion, setExpandedSummaryAccordion] = useState<{
    [key: string]: boolean;
  }>({ ...initialExpandedSummaryState });

  const handlePermissionAccordionChange =
    (module: string) => (_: SyntheticEvent, newExpanded: boolean) => {
      setExpandedAccordion((prev) => ({
        ...prev,
        [module]: newExpanded,
      }));
    };

  const handleSummaryPermissionAccordionChange =
    (module: string) => (_: SyntheticEvent, newExpanded: boolean) => {
      setExpandedSummaryAccordion((prev) => ({
        ...prev,
        [module]: newExpanded,
      }));
    };

  const handleIOSSwitchChange = (
    name: string,
    nestedPermissions?: { groups: IPermission[]; disabled: boolean },
    permission?: IPermissionModule,
  ) => {
    return (event: ChangeEvent<HTMLInputElement>) => {
      const isChecked = event.target.checked;
      setValue(name, isChecked);

      if (!name.includes('view') && isChecked) {
        const viewPermission = `permission-view_${name.split('_')[1]}`;
        if (!watch(viewPermission)) {
          setValue(viewPermission, true);
        }
      } else if (
        name.includes('view') &&
        !isChecked &&
        nestedPermissions?.disabled
      ) {
        nestedPermissions.groups.forEach((perm) => {
          setValue(`permission-${perm.codename}`, false);
        });
      }

      if (nestedPermissions && !nestedPermissions?.disabled) {
        nestedPermissions.groups.forEach((permission) => {
          if (!disabledPermissions.includes(permission.codename)) {
            setValue(`permission-${permission.codename}`, isChecked);
          }
        });
      }

      const selectedPermissions = Object.keys(watch())
        .filter((key) => key.startsWith('permission-') && watch(key))
        .map((key) => {
          const codename = key.replace('permission-', '');
          const permission = permissions
            ?.flatMap((permission) => permission.permissions)
            .find((perm) => perm.codename === codename);
          return permission
            ? { id: permission.id, codename: permission.codename }
            : null;
        })
        .filter(
          (perm) =>
            perm !== null && !disabledPermissions.includes(perm.codename),
        )
        .map((perm) => perm!.id);

      if (permission && !nestedPermissions?.disabled) {
        const groupedPermissions = groupPermissionsByContentType(permission);

        Object.entries(groupedPermissions).forEach(
          ([module, permissionsGroups]) => {
            permissionsGroups.forEach((perm) => {
              if (isChecked || selectedPermissions.includes(perm.id)) {
                setValue(`permission-${perm.codename}`, isChecked);
              }
            });
            setValue(`contentType-${module}`, isChecked);
          },
        );
      }

      const hasAllSelectedPermissionsGroup = nestedPermissions?.groups.every(
        (perm) => {
          return selectedPermissions.includes(perm.id);
        },
      );

      if (hasAllSelectedPermissionsGroup) {
        setValue(
          `contentType-${nestedPermissions?.groups[0].content_type.name}`,
          true,
        );
      } else {
        setValue(
          `contentType-${nestedPermissions?.groups[0].content_type.name}`,
          false,
        );
      }

      const hasAllSelectedPermissions = permissions?.every((permission) => {
        const groupedPermissions = groupPermissionsByContentType(permission);
        return Object.entries(groupedPermissions).every(([_, permissions]) =>
          permissions.every((perm) => selectedPermissions.includes(perm.id)),
        );
      });

      // Iterate through all permissions to set the value of the parent Switch
      permissions?.forEach((permission) => {
        if (hasAllSelectedPermissions) {
          setValue(`contentType-${permission.id}`, true);
        } else {
          setValue(`contentType-${permission.id}`, false);
        }
      });

      // Check if all permissions from all groups are selected before setting the parent switch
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

      onPermissionsChange(selectedPermissions);
    };
  };

  return (
    <Box sx={{ paddingBottom: 4 }}>
      <Typography variant="h6" marginBottom="16px">
        Permissões personalizadas
      </Typography>
      <Box sx={{ border: 'solid 1px #e6e6e6', borderRadius: '12px' }}>
        {permissions?.map((permission) => {
          const groupedPermissions = groupPermissionsByContentType(permission);

          const isPermissionChecked = (perm: IPermission) => {
            const allPermissionsSelected = permission.permissions.every((p) =>
              selectedPermissions?.includes(p.id),
            );

            if (selectedPermissions) {
              return allPermissionsSelected;
            } else if (!newUserSelected) {
              return (
                (selectedInitialUserEdit?.user_permissions.some(
                  (userPerm) => userPerm.codename === perm.codename,
                ) &&
                  watch(`permission-${perm.codename}`)) ||
                (selectedInitialUserEdit?.groups.some((group) =>
                  group.permissions.some(
                    (groupPerm) => groupPerm.codename === perm.codename,
                  ),
                ) &&
                  watch(`permission-${perm.codename}`)) ||
                allPermissionsSelected
              );
            } else {
              return (
                (newUserSelected?.user_permissions.some(
                  (userPerm) => userPerm.codename === perm.codename,
                ) &&
                  watch(`permission-${perm.codename}`)) ||
                (newUserSelected?.groups.some((group) =>
                  group.permissions.some(
                    (groupPerm) => groupPerm.codename === perm.codename,
                  ),
                ) &&
                  watch(`permission-${perm.codename}`)) ||
                allPermissionsSelected
              );
            }
          };

          return (
            <Accordion
              key={permission.id}
              disabled={isTypeAdmin}
              expanded={expandedAccordion[`module-${permission.id}`] ?? true}
              onChange={handlePermissionAccordionChange(
                `module-${permission.id}`,
              )}
              sx={{
                ':last-of-type': {
                  borderRadius: '12px !important',
                },
                ':first-of-type': {
                  borderRadius: '12px !important',
                },
                '.MuiAccordionSummary-content.Mui-expanded': {
                  margin: '12px 0',
                },
                '.MuiAccordionSummary-root.Mui-expanded': {
                  minHeight: '48px',
                },
                m: '0px !important',
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMore />}
                sx={{
                  flexDirection: 'row-reverse',
                  '.MuiAccordionSummary-content': {
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    m: '0 !important',
                  },
                }}
              >
                <Typography variant="body2" ml="8px" fontWeight="medium">
                  {permission.name}
                </Typography>
                <IOSSwitch
                  name={`contentType-${permission.id}`}
                  checked={
                    (permission.permissions.every((perm) =>
                      disabledPermissions.includes(perm.codename),
                    ) ||
                      watch(`contentType-${permission.id}`) ||
                      permission.permissions.every(isPermissionChecked)) ??
                    false
                  }
                  disabled={permission.permissions.every((perm) =>
                    disabledPermissions.includes(perm.codename),
                  )}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={(e) => e.stopPropagation()}
                  onChange={handleIOSSwitchChange(
                    `contentType-${permission.id}`,
                    { groups: permission.permissions, disabled: false },
                    permission,
                  )}
                />
              </AccordionSummary>
              <AccordionDetails sx={{ p: '0 16px' }}>
                {Object.entries(groupedPermissions).map(
                  ([module, permissionsGroups]) => (
                    <Accordion
                      key={module}
                      disabled={isTypeAdmin}
                      expanded={
                        expandedSummaryAccordion[`module-${module}`] ?? true
                      }
                      onChange={handleSummaryPermissionAccordionChange(
                        `module-${module}`,
                      )}
                      sx={{
                        ':last-of-type': {
                          borderRadius: '12px !important',
                        },
                        '.MuiAccordionSummary-content.Mui-expanded': {
                          margin: '12px 0',
                        },
                        '.MuiAccordionSummary-root.Mui-expanded': {
                          minHeight: '48px',
                        },
                        '&.Mui-disabled': {
                          backgroundColor: 'transparent',
                        },
                        m: '0px !important',
                      }}
                    >
                      <AccordionSummary
                        expandIcon={<ExpandMore />}
                        sx={{
                          flexDirection: 'row-reverse',
                          pr: 0,
                          '.MuiAccordionSummary-content': {
                            justifyContent: 'space-between',
                            m: '0',
                            alignItems: 'center',
                          },
                        }}
                      >
                        <Typography variant="body2" ml="8px" fontSize="12px">
                          {module.charAt(0).toUpperCase() + module.slice(1)}
                        </Typography>
                        <IOSSwitch
                          name={`contentType-${module}`}
                          disabled={
                            nameDisableModuleSwitch.includes(module) ||
                            permissionsGroups.every((perm) =>
                              disabledPermissions.includes(perm.codename),
                            )
                          }
                          checked={
                            permissionsGroups.every((perm) =>
                              watch(`permission-${perm.codename}`),
                            ) ?? false
                          }
                          onClick={(e) => e.stopPropagation()}
                          onFocus={(e) => e.stopPropagation()}
                          onChange={handleIOSSwitchChange(
                            `contentType-${module}`,
                            { groups: permissionsGroups, disabled: false },
                          )}
                        />
                      </AccordionSummary>
                      <AccordionDetails
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          pr: 0,
                          pl: 6,
                        }}
                      >
                        {permissionsGroups.map((permission) => (
                          <Box
                            key={permission.id}
                            display="flex"
                            justifyContent="space-between"
                            color={
                              isTypeAdmin ? 'text.disabled' : 'text.primary'
                            }
                            sx={{
                              '.MuiSwitch-root': {
                                opacity: isTypeAdmin ? 0.54 : 1,
                              },
                            }}
                          >
                            <Typography fontSize="12px">
                              {permission.name}
                            </Typography>
                            <IOSSwitch
                              name={`permission-${permission.codename}`}
                              disabled={
                                isTypeAdmin ||
                                (hasDisabledSwitch &&
                                  watch(`permission-${permission.codename}`) &&
                                  selectedPermissionGroup?.some(
                                    (perm) =>
                                      perm.codename === permission.codename,
                                  )) ||
                                (hasDisabledSwitch &&
                                  disabledPermissions.includes(
                                    permission.codename,
                                  ))
                              }
                              checked={
                                watch(`permission-${permission.codename}`) ??
                                false
                              }
                              onChange={handleIOSSwitchChange(
                                `permission-${permission.codename}`,
                                { groups: permissionsGroups, disabled: true },
                              )}
                            />
                          </Box>
                        ))}
                      </AccordionDetails>
                    </Accordion>
                  ),
                )}
              </AccordionDetails>
            </Accordion>
          );
        })}
      </Box>
    </Box>
  );
}
