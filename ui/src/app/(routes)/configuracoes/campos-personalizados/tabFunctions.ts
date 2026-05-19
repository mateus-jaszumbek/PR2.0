import { Dispatch, SetStateAction, SyntheticEvent } from 'react';

import { AxiosInstance } from 'axios';
import { t } from 'i18next';

import { Toast } from '@/lib/Toast';
import {
  DynamicFieldOption,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { HandleErrorOptions } from '@/utils/handlers';
import { DragEndEvent } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

export const startEditingTab = (
  tab: DynamicFieldTab,
  setEditingTabId: Dispatch<SetStateAction<number | null>>,
  setEditingTabName: Dispatch<SetStateAction<string>>,
): void => {
  setEditingTabId(tab.id);
  setEditingTabName(tab.name);
};

export const finishEditingTab = async (
  tab: DynamicFieldTab,
  editingTabName: string,
  setEditingTabId: Dispatch<SetStateAction<number | null>>,
  setEditingTabName: Dispatch<SetStateAction<string>>,
  setIsLoadingEdit: Dispatch<SetStateAction<boolean>>,
  setDynamicTabs: Dispatch<SetStateAction<DynamicFieldTab[]>>,
  api: AxiosInstance,
  handleErrorAsync: (fn: () => Promise<any>) => Promise<[any, any]>,
): Promise<void> => {
  if (editingTabName === '' || editingTabName === tab.name) {
    setEditingTabId(null);
    setEditingTabName('');
    return;
  }
  setIsLoadingEdit(true);
  const trimmedName = editingTabName.trim();
  if (trimmedName && trimmedName !== tab.name) {
    const [, error] = await handleErrorAsync(async () => {
      await api.put(`/api/dynamic_field_tabs/${tab.id}/`, {
        name: trimmedName,
        position: tab.position,
      });
    });
    setIsLoadingEdit(false);
    if (error) {
      Toast('error', error.message);
      return;
    }
    setDynamicTabs((prev) =>
      prev.map((t) => (t.id === tab.id ? { ...t, name: trimmedName } : t)),
    );
  }
  setEditingTabId(null);
  setEditingTabName('');
};

export const initializeDeleteTab = (
  tab: DynamicFieldTab,
  setTabSelectedDeletion: Dispatch<SetStateAction<DynamicFieldTab | null>>,
  setIsOpenDeleteTab: Dispatch<SetStateAction<boolean>>,
): void => {
  setTabSelectedDeletion(tab);
  setIsOpenDeleteTab(true);
};

export const deleteTab = async (
  tab: DynamicFieldTab,
  setIsLoadingEdit: Dispatch<SetStateAction<boolean>>,
  setDynamicTabs: Dispatch<SetStateAction<DynamicFieldTab[]>>,
  setIsOpenDeleteTab: Dispatch<SetStateAction<boolean>>,
  api: AxiosInstance,
  handleErrorAsync: (
    fn: () => Promise<any>,
    options?: HandleErrorOptions,
  ) => Promise<[any, any]>,
): Promise<void> => {
  setIsLoadingEdit(true);
  const [, error] = await handleErrorAsync(
    async () => {
      await api.delete(`/api/dynamic_field_tabs/${tab.id}/`);
    },
    {
      biddenMessage: t(
        'Não é possível excluir a aba, pois ela possui campos ou grupos associados. Remova-os antes de excluí-la.',
      ),
    },
  );

  if (error) {
    Toast('error', error.message);
    setIsLoadingEdit(false);
    setIsOpenDeleteTab(false);
    return;
  }

  setDynamicTabs((prev) => {
    const newTabs = prev
      .filter((t) => t.id !== tab.id)
      .map((t, index) => ({ ...t, position: index + 1 }));
    setIsLoadingEdit(false);
    setIsOpenDeleteTab(false);
    return newTabs;
  });
};

export function createHandleTabChange(
  dynamicTabs: DynamicFieldTab[],
  setSelectedTab: React.Dispatch<React.SetStateAction<number>>,
  setAssignedFields: React.Dispatch<React.SetStateAction<DynamicFieldOption[]>>,
  setAvailableFields: React.Dispatch<
    React.SetStateAction<DynamicFieldOption[]>
  >,
): (event: SyntheticEvent, newValue: number) => Promise<void> {
  return async (_: SyntheticEvent, newValue: number): Promise<void> => {
    const tabIndex = dynamicTabs.findIndex((tab) => tab.position === newValue);
    setSelectedTab(tabIndex);
    const selectedTabData = dynamicTabs[tabIndex];

    if (selectedTabData) {
      const activeFields = selectedTabData.no_groups_dynamic_fields.filter(
        (field) => field.is_active,
      );
      setAssignedFields(activeFields);
      const inactiveFields = selectedTabData.no_groups_dynamic_fields.filter(
        (field) => !field.is_active,
      );
      setAvailableFields(inactiveFields);
    }
  };
}

export function createHandleNewTabSubmit(
  newTabName: string,
  setNewTabName: React.Dispatch<React.SetStateAction<string>>,
  setIsCreatingNewTab: React.Dispatch<React.SetStateAction<boolean>>,
  setIsLoadingEdit: React.Dispatch<React.SetStateAction<boolean>>,
  dynamicTabs: DynamicFieldTab[],
  selectedIndex: number,
  setDynamicTabs: React.Dispatch<React.SetStateAction<DynamicFieldTab[]>>,
  api: AxiosInstance,
  handleErrorAsync: (fn: () => Promise<any>) => Promise<[any, any]>,
  resetInterfaceState: () => void,
): () => Promise<void> {
  return async (): Promise<void> => {
    if (newTabName.trim() === '') {
      setIsCreatingNewTab(false);
      return;
    }
    setIsLoadingEdit(true);
    const [newTab, newTabError] = await handleErrorAsync(async () => {
      return await api.post('/api/dynamic_field_tabs/', {
        name: newTabName,
        module: dynamicTabs[selectedIndex].module,
        position: dynamicTabs.length + 1,
      });
    });
    setIsLoadingEdit(false);
    if (newTabError) {
      Toast('error', newTabError.message);
      return;
    }
    Toast('success', t('Nova aba criada com sucesso!'));
    setDynamicTabs((prev) => [
      ...prev,
      {
        ...newTab.data,
        no_groups_dynamic_fields: [],
        groups: [],
      },
    ]);
    resetInterfaceState();
    setIsCreatingNewTab(false);
    setNewTabName('');
  };
}

export function createHandleTabDragEnd(
  dynamicTabs: DynamicFieldTab[],
  setDynamicTabs: React.Dispatch<React.SetStateAction<DynamicFieldTab[]>>,
  setSelectedTab: React.Dispatch<React.SetStateAction<number>>,
  setAssignedFields: React.Dispatch<React.SetStateAction<DynamicFieldOption[]>>,
  setAvailableFields: React.Dispatch<
    React.SetStateAction<DynamicFieldOption[]>
  >,
  api: AxiosInstance,
  handleErrorAsync: (fn: () => Promise<any>) => Promise<[any, any]>,
  setIsLoadingEdit: React.Dispatch<React.SetStateAction<boolean>>,
): (event: DragEndEvent) => void {
  return (event: DragEndEvent): void => {
    setIsLoadingEdit(true);
    const { active, over } = event;
    if (!over) {
      setIsLoadingEdit(false);
      return;
    }
    (async () => {
      // Save previous state for rollback
      const previousTabs = [...dynamicTabs];
      const oldIndex = dynamicTabs.findIndex((tab) => tab.id === active.id);
      const newIndex = dynamicTabs.findIndex((tab) => tab.id === over.id);
      if (oldIndex === -1 || newIndex === -1) {
        setIsLoadingEdit(false);
        return;
      }
      const newTabs = arrayMove(dynamicTabs, oldIndex, newIndex);

      const bulkPayload = newTabs.map((tab, idx) => ({
        id: tab.id,
        position: idx + 1,
      }));

      // Optimistically update the frontend
      setDynamicTabs(newTabs);
      setSelectedTab(newIndex);
      const newSelectedTab = newTabs[newIndex];
      if (newSelectedTab) {
        const activeFields = newSelectedTab.no_groups_dynamic_fields.filter(
          (field) => field.is_active,
        );
        setAssignedFields(activeFields);
        const inactiveFields = newSelectedTab.no_groups_dynamic_fields.filter(
          (field) => !field.is_active,
        );
        setAvailableFields(inactiveFields);
      }

      const [, error] = await handleErrorAsync(async () => {
        await api.put('/api/dynamic_field_tabs/bulk/', bulkPayload);
      });
      if (error) {
        Toast('error', error.message);
        setDynamicTabs(previousTabs);
        const prevIndex = previousTabs.findIndex((tab) => tab.id === active.id);
        setSelectedTab(prevIndex >= 0 ? prevIndex : 0);
      }
      setIsLoadingEdit(false);
    })();
  };
}
