import { AxiosInstance } from 'axios';
import { t } from 'i18next';

import { Toast } from '@/lib/Toast';
import {
  DynamicFieldGroup,
  DynamicFieldOption,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { HandleErrorOptions } from '@/utils/handlers';

export const deleteField = async (
  field: DynamicFieldOption,
  setIsLoadingEdit: (loading: boolean) => void,
  setDynamicTabs: React.Dispatch<React.SetStateAction<DynamicFieldTab[]>>,
  setAvailableFields: React.Dispatch<
    React.SetStateAction<DynamicFieldOption[]>
  >,
  setAssignedFields: React.Dispatch<React.SetStateAction<DynamicFieldOption[]>>,
  setAccordionFields: React.Dispatch<
    React.SetStateAction<Record<string, DynamicFieldOption[]>>
  >,
  setIsOpenDeleteField: (open: boolean) => void,
  api: AxiosInstance,
  handleErrorAsync: (
    fn: () => Promise<any>,
    options?: HandleErrorOptions,
  ) => Promise<[any, any]>,
) => {
  setIsLoadingEdit(true);

  const [_, error] = await handleErrorAsync(async () => {
    await api.delete(`/api/dynamic_fields/${field.id}/`);
  });

  if (error) {
    Toast('error', error.message);
    setIsLoadingEdit(false);
    return;
  }

  setDynamicTabs((prevTabs: DynamicFieldTab[]): DynamicFieldTab[] =>
    prevTabs.map(
      (tab: DynamicFieldTab): DynamicFieldTab => ({
        ...tab,
        no_groups_dynamic_fields: tab.no_groups_dynamic_fields.filter(
          (f: DynamicFieldOption): boolean => f.id !== field.id,
        ),
        groups: tab.groups?.map(
          (group: DynamicFieldGroup): DynamicFieldGroup => ({
            ...group,
            fields: group.fields?.filter(
              (f: DynamicFieldOption): boolean => f.id !== field.id,
            ),
          }),
        ),
      }),
    ),
  );

  setAvailableFields((prevFields) =>
    prevFields.filter((f: DynamicFieldOption) => f.id !== field.id),
  );

  setAssignedFields((prevFields) =>
    prevFields.filter((f: DynamicFieldOption) => f.id !== field.id),
  );

  setAccordionFields((prevFields) => {
    const updatedFields = { ...prevFields };
    Object.keys(updatedFields).forEach((key) => {
      updatedFields[key] = updatedFields[key].filter(
        (f: DynamicFieldOption) => f.id !== field.id,
      );
    });
    return updatedFields;
  });

  Toast('success', t('Campo excluído com sucesso'));
  setIsLoadingEdit(false);
  setIsOpenDeleteField(false);
};

export const updateFieldEverywhere = (
  field: DynamicFieldOption,
  setAssignedFields: React.Dispatch<React.SetStateAction<DynamicFieldOption[]>>,
  setAvailableFields: React.Dispatch<
    React.SetStateAction<DynamicFieldOption[]>
  >,
  setAccordionFields: React.Dispatch<
    React.SetStateAction<Record<string, DynamicFieldOption[]>>
  >,
  setDynamicTabs: React.Dispatch<React.SetStateAction<DynamicFieldTab[]>>,
) => {
  setAssignedFields((fields: DynamicFieldOption[]) =>
    fields.filter(
      (assignedField: DynamicFieldOption) => assignedField.id !== field.id,
    ),
  );
  setAvailableFields((fields: DynamicFieldOption[]) =>
    fields.filter(
      (availableField: DynamicFieldOption) => availableField.id !== field.id,
    ),
  );
  setAccordionFields((groups: Record<string, DynamicFieldOption[]>) => {
    const newGroups: Record<string, DynamicFieldOption[]> = { ...groups };
    Object.keys(newGroups).forEach((groupId) => {
      newGroups[groupId] = (newGroups[groupId] || []).filter(
        (accordionField: DynamicFieldOption) => accordionField.id !== field.id,
      );
    });
    return newGroups;
  });

  setDynamicTabs((tabs: DynamicFieldTab[]) => {
    const tabsWithoutField = tabs.map((tab: DynamicFieldTab) => ({
      ...tab,
      no_groups_dynamic_fields: tab.no_groups_dynamic_fields.filter(
        (noGroupField: DynamicFieldOption) => noGroupField.id !== field.id,
      ),
      groups:
        tab.groups?.map((group: DynamicFieldGroup) => ({
          ...group,
          fields:
            group.fields?.filter(
              (groupField: DynamicFieldOption) => groupField.id !== field.id,
            ) || [],
        })) || [],
    }));

    const targetTabIndex = tabsWithoutField.findIndex(
      (t: DynamicFieldTab) => t.id === (field as any).tab,
    );
    if (targetTabIndex === -1) {
      return tabsWithoutField;
    }

    const nextTabs = [...tabsWithoutField];
    const targetTab = { ...nextTabs[targetTabIndex] } as DynamicFieldTab;

    const rawGroup: number | number[] | null | undefined = (field as any).group;
    const groupId: number | null = Array.isArray(rawGroup)
      ? (rawGroup[0] ?? null)
      : rawGroup === 0
        ? null
        : ((rawGroup as number | null | undefined) ?? null);

    if (groupId === null) {
      const merged = [
        ...(targetTab.no_groups_dynamic_fields || []),
        { ...field },
      ];
      merged.sort(
        (fieldA: DynamicFieldOption, fieldB: DynamicFieldOption) =>
          (fieldA.position ?? 0) - (fieldB.position ?? 0),
      );
      targetTab.no_groups_dynamic_fields = merged;
    } else {
      targetTab.groups = (targetTab.groups || []).map(
        (group: DynamicFieldGroup) => {
          if (group.id !== groupId) return group;
          const merged = [...(group.fields || []), { ...field }];
          merged.sort(
            (fieldA: DynamicFieldOption, fieldB: DynamicFieldOption) =>
              (fieldA.position ?? 0) - (fieldB.position ?? 0),
          );
          return { ...group, fields: merged };
        },
      );
    }

    nextTabs[targetTabIndex] = targetTab;
    return nextTabs;
  });
};
