'use client';
import { useRef, useState, useEffect, ChangeEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import { removeKeysFromLocalStorage } from '@/components/CustomDataGrid/util';
import NewField from '@/components/Modals/CustomFields/NewField';
import NewGrouper from '@/components/Modals/CustomFields/NewGrouper';
import ModalDefault from '@/components/Modals/ModalDefault';
import SaveStatusIndicator from '@/components/SaveStatusIndicator';
import WarningDesktop from '@/components/WarningDesktop';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import attention_blue from '@/images/attention_blue.svg';
import attention from '@/images/attention.svg';
import completing from '@/images/completing.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import {
  DynamicFieldGroup,
  DynamicFieldOption,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasModulePermission } from '@/utils/plans';
import {
  DragEndEvent,
  closestCenter,
  pointerWithin,
  DndContext,
  DragOverlay,
  DragStartEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import {
  Add,
  AddOutlined,
  DeleteOutline,
  DragIndicator,
  EditOutlined,
  ErrorOutline,
  ExpandMore,
  KeyboardArrowDownOutlined,
} from '@mui/icons-material';
import { TabContext, TabList } from '@mui/lab';
import { useMediaQuery } from '@mui/material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  ClickAwayListener,
  Grow,
  InputAdornment,
  MenuItem,
  MenuList,
  Paper,
  Popper,
  Skeleton,
  Tab,
  TextField,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

import { deleteField } from './fieldFunctions';
import { deleteGrouper } from './grouperFunctions';
import {
  startEditingTab,
  finishEditingTab,
  initializeDeleteTab,
  deleteTab,
  createHandleTabChange,
  createHandleNewTabSubmit,
  createHandleTabDragEnd,
} from './tabFunctions';

interface IBulkUpdatePayload {
  id: number;
  tab: number;
  group: number | null;
  is_active: boolean;
  position: number;
}

export default function CustomFields() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const anchorRef = useRef<HTMLButtonElement>(null);

  const { setIsLoading } = useLoading();

  const [moduleFilter, setModuleFilter] = useState('customers');

  const [dynamicFieldTabs, setDynamicFieldTabs] = useState<DynamicFieldTab[]>(
    [],
  );

  const [dynamicTabs, setDynamicTabs] = useState<DynamicFieldTab[]>([]);

  const [isLoadingEdit, setIsLoadingEdit] = useState(false);

  const [isOpenDeleteTab, setIsOpenDeleteTab] = useState(false);
  const [tabSelectedDeletion, setTabSelectedDeletion] =
    useState<DynamicFieldTab | null>(null);

  const [editingTabId, setEditingTabId] = useState<number | null>(null);
  const [editingTabName, setEditingTabName] = useState('');

  const [openModule, setOpenModule] = useState(false);
  const [openNewField, setOpenNewField] = useState(false);
  const [openNewGrouper, setOpenNewGrouper] = useState(false);
  const [editField, setEditField] = useState<DynamicFieldOption | null>(null);
  const [editGrouper, setEditGrouper] = useState<DynamicFieldGroup | null>(
    null,
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedTab, setSelectedTab] = useState<number>(0);
  const [availableFields, setAvailableFields] = useState<DynamicFieldOption[]>(
    [],
  );
  const [assignedFields, setAssignedFields] = useState<DynamicFieldOption[]>(
    [],
  );
  const [draggingField, setDraggingField] = useState<DynamicFieldOption | null>(
    null,
  );

  const [dragOverField, setDragOverField] = useState<number | null>(null);
  const [dragOverContainer, setDragOverContainer] = useState<string | null>(
    null,
  );

  // State to manage fields for each accordion group
  const [accordionFields, setAccordionFields] = useState<
    Record<string, DynamicFieldOption[]>
  >({});

  const [isCreatingNewTab, setIsCreatingNewTab] = useState(false);
  const [newTabName, setNewTabName] = useState('');

  const [isOpenDeleteGroup, setIsOpenDeleteGroup] = useState(false);
  const [groupSelectedDeletion, setGroupSelectedDeletion] =
    useState<DynamicFieldGroup | null>(null);

  const [isOpenDeleteField, setIsOpenDeleteField] = useState(false);
  const [isOpenDeleteOptionField, setIsOpenDeleteOptionField] = useState(false);
  const [fieldSelectedDeletion, setFieldSelectedDeletion] =
    useState<DynamicFieldOption | null>(null);

  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');

  const [isManuallyEditing, setIsManuallyEditing] = useState(false);

  const initializeDeleteGroup = (group: DynamicFieldGroup) => {
    setGroupSelectedDeletion(group);
    setIsOpenDeleteGroup(true);
  };

  const initializeDeleteField = (field: DynamicFieldOption) => {
    setFieldSelectedDeletion(field);
    setIsOpenDeleteOptionField(true);
  };

  const handleOpenDeleteConfirmationModal = () => {
    setIsOpenDeleteOptionField(false);
    setIsOpenDeleteField(true);
  };

  useEffect(() => {
    if (isOpenDeleteField) setDeleteConfirmationText('');
  }, [isOpenDeleteField]);

  const resetInterfaceState = () => {
    setSelectedTab(dynamicTabs.length);
    setAvailableFields([]);
    setAssignedFields([]);
    setAccordionFields({});
    setDragOverField(null);
    setDragOverContainer(null);
    setDraggingField(null);
    setOpenNewField(false);
    setOpenNewGrouper(false);
    setEditField(null);
    setEditGrouper(null);
    setOpenModule(false);
  };

  const headerBreadcrumbs = [
    { label: t('Configurações'), href: ROUTES.settings.index },
    { label: t('Campos personalizados') },
  ];

  const moduleOptions = [
    {
      label: 'Módulo Clientes',
      module: 'client' as const,
      filter: 'customers',
    },
    {
      label: 'Módulo Contratos',
      module: 'contract' as const,
      filter: 'contracts',
    },
    {
      label: 'Módulo Análises',
      module: 'analyze' as const,
      filter: 'analysis',
    },
  ];

  const options = moduleOptions.filter((opt) => {
    if (opt.module === 'client') return true;
    return hasModulePermission(opt.module, user);
  });

  const handleChangeOpenEditFieldModal = async (
    idField: string | number,
    containerField: string,
    groupId?: number,
  ) => {
    let field: DynamicFieldOption | undefined;

    if (containerField === 'available') {
      field = availableFields.find((field) => field.id === idField);
    } else if (containerField === 'assigned') {
      field = assignedFields.find((field) => field.id === idField);
    } else if (groupId) {
      const groupFields = accordionFields[groupId.toString()] || [];
      field = groupFields.find((field) => field.id === idField);
    }

    if (field) {
      setEditField(field);
      setOpenNewField(true);
    }
  };

  const handleChangeOpenEditGrouperModal = (groupId?: number) => {
    if (groupId) {
      const groupData = dynamicTabs
        ?.flatMap((tab) => tab.groups || [])
        .find((group) => group.id === groupId);

      if (groupData) {
        const tabGroups =
          dynamicTabs.find((tab) => tab.id === groupData.tab)?.groups || [];
        const groupPosition =
          tabGroups.findIndex((group) => group.id === groupId) + 1;

        setEditGrouper({ ...groupData, position: groupPosition });
      }
    } else {
      setEditGrouper(null);
    }
    setOpenNewGrouper(true);
  };

  const handleChangeOpenNewFieldModal = () => {
    setEditField(null);
    setOpenNewField(!openNewField);
  };

  const handleChangeOpenNewGrouperModal = () => {
    setOpenNewGrouper(!openNewGrouper);
    setEditGrouper(null);
  };

  // Function for selecting an option from the module menu
  const handleMenuItemClick = (
    _: React.MouseEvent<HTMLLIElement, MouseEvent>,
    index: number,
  ) => {
    setSelectedIndex(index);
    setModuleFilter(options[index].filter);
    setOpenModule(false);
  };

  // Function to toggle the visibility of the module menu
  const handleModuleToggle = () => {
    setOpenModule((prevOpen) => !prevOpen);
  };

  // Function to close the module menu by clicking outside
  const handleModuleClose = (event: Event) => {
    if (
      anchorRef.current &&
      anchorRef.current.contains(event.target as HTMLElement)
    ) {
      return;
    }

    setOpenModule(false);
  };

  // Function called when dragging a field
  const handleDragStart = (event: DragStartEvent) => {
    const activeContainer =
      event.active.data.current?.container === 'available'
        ? availableFields
        : event.active.data.current?.container === 'assigned'
          ? assignedFields
          : accordionFields[
              event.active.data.current?.groupId?.toString() || ''
            ] || [];

    const draggedField = activeContainer.find(
      (field) => field.id === event.active.id,
    );

    setDraggingField(
      draggedField
        ? { ...draggedField, group: event.active.data.current?.groupId || [] }
        : null,
    );
  };

  // Function called when dragging one field over another
  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;

    setDragOverField(over?.id ? Number(over.id) : null);
    setDragOverContainer(over?.data.current?.container || null);

    if (over?.data.current?.container === 'group') {
      setDraggingField((prev) => {
        if (!prev) return null;
        return { ...prev, group: over.data.current?.groupId ?? prev.group };
      });
    }
  };

  // Function called at the end of a field drag
  const handleDragEnd = async (event: DragEndEvent) => {
    setIsLoading(true);
    setIsManuallyEditing(true);
    const { active, over } = event;
    if (!over) {
      setIsLoading(false);
      setIsManuallyEditing(false);
      return;
    }
    const activeContainer = active.data.current?.container;
    const overContainer = over.data.current?.container;

    const movedToAvailableFieldNames: string[] = [];

    const removeFromVisibleColumns = (fieldNames: string[]) => {
      if (fieldNames.length === 0) return;
      if (moduleFilter !== 'analysis' && moduleFilter !== 'contracts') return;

      const companyId = user?.membership.company.id;
      if (!companyId) return;

      const storageKey = `visible-${moduleFilter}-columns-${companyId}`;

      const keysToRemove = fieldNames.filter(Boolean);

      removeKeysFromLocalStorage(storageKey, keysToRemove);
    };

    // Clear drag state
    setDraggingField(null);
    setDragOverField(null);
    setDragOverContainer(null);

    // Copy current arrays to local variables
    let finalAvailableFields = [...availableFields];
    let finalAssignedFields = [...assignedFields];
    let finalAccordionFields = { ...accordionFields };

    const currentTab = dynamicTabs[selectedTab];

    let didChange = false;
    if (
      (activeContainer === 'available' || activeContainer === 'assigned') &&
      overContainer === 'group'
    ) {
      const groupId = over.data.current?.groupId;
      if (groupId) {
        const sourceContainer =
          activeContainer === 'available'
            ? finalAvailableFields
            : finalAssignedFields;

        const sourceIndex = sourceContainer.findIndex(
          (field) => field.id === active.id,
        );

        if (sourceIndex !== -1) {
          const [movedField] = sourceContainer.splice(sourceIndex, 1);

          if (activeContainer === 'available') {
            finalAvailableFields = [...sourceContainer];
          } else {
            finalAssignedFields = [...sourceContainer];
          }

          const groupKey = groupId.toString();
          const groupFields = finalAccordionFields[groupKey] || [];
          let targetIndex;
          if (
            typeof over.id === 'string' &&
            over.id.startsWith('group-empty-')
          ) {
            targetIndex = groupFields.length;
          } else {
            targetIndex = groupFields.findIndex(
              (field) => field.id === Number(over.id),
            );
            if (targetIndex === -1) targetIndex = groupFields.length;
          }

          const newGroupFields = [...groupFields];
          newGroupFields.splice(targetIndex, 0, {
            ...movedField,
            name: movedField.name,
            group: groupId,
          });

          finalAccordionFields = {
            ...finalAccordionFields,
            [groupKey]: newGroupFields,
          };

          didChange = true;
        }
      }
    } else if (activeContainer === 'group' && overContainer === 'available') {
      const groupId = active.data.current?.groupId;

      if (groupId) {
        const groupKey = groupId.toString();
        const groupFields = finalAccordionFields[groupKey] || [];
        const sourceIndex = groupFields.findIndex(
          (field) => field.id === active.id,
        );

        if (sourceIndex !== -1) {
          const [movedField] = groupFields.splice(sourceIndex, 1);

          movedToAvailableFieldNames.push(movedField.name);
          finalAccordionFields = {
            ...finalAccordionFields,
            [groupKey]: groupFields,
          };

          let targetIndex;
          if (over?.id === 'available-empty') {
            targetIndex = 0;
          } else {
            targetIndex = finalAvailableFields.findIndex(
              (field) => field.id === Number(over.id),
            );
            if (targetIndex < 0) targetIndex = finalAvailableFields.length;
          }

          const updatedAvailableFields = [...finalAvailableFields];
          updatedAvailableFields.splice(targetIndex, 0, {
            ...movedField,
            name: movedField.name,
            group: null,
          });
          finalAvailableFields = updatedAvailableFields;

          didChange = true;
        }
      }
    } else if (activeContainer === 'group' && overContainer === 'group') {
      const sourceGroupId = active.data.current?.groupId;
      const targetGroupId = over.data.current?.groupId;

      if (sourceGroupId && targetGroupId) {
        const sourceKey = sourceGroupId.toString();
        const targetKey = targetGroupId.toString();
        const sourceFields = finalAccordionFields[sourceKey] || [];
        const targetFields = finalAccordionFields[targetKey] || [];

        const sourceIndex = sourceFields.findIndex(
          (field) => field.id === active.id,
        );
        let targetIndex: number;
        if (
          typeof over.id === 'string' &&
          (over.id as string).startsWith('group-empty-')
        ) {
          targetIndex = targetFields.length;
        } else {
          targetIndex = targetFields.findIndex((field) => field.id === over.id);
          if (targetIndex < 0) targetIndex = targetFields.length;
        }

        if (sourceIndex !== -1) {
          const [movedField] = sourceFields.splice(sourceIndex, 1);

          movedField.group = targetGroupId;

          if (sourceGroupId === targetGroupId) {
            sourceFields.splice(targetIndex, 0, movedField);
            finalAccordionFields = {
              ...finalAccordionFields,
              [sourceKey]: sourceFields,
            };
          } else {
            targetFields.splice(targetIndex, 0, movedField);
            finalAccordionFields = {
              ...finalAccordionFields,
              [sourceKey]: sourceFields,
              [targetKey]: targetFields,
            };
          }

          didChange = true;
        }
      }
    } else if (activeContainer && activeContainer !== overContainer) {
      const sourceContainer =
        activeContainer === 'available'
          ? finalAvailableFields
          : activeContainer === 'assigned'
            ? finalAssignedFields
            : finalAccordionFields[
                active.data.current?.groupId?.toString() || ''
              ] || [];

      const targetContainer =
        overContainer === 'available'
          ? [...finalAvailableFields]
          : overContainer === 'assigned'
            ? finalAssignedFields
            : finalAccordionFields[
                over.data.current?.groupId?.toString() || ''
              ] || [];

      const activeIndex = sourceContainer.findIndex(
        (field) => field.id === active.id,
      );

      if (activeIndex !== -1) {
        const [movedField] = sourceContainer.splice(activeIndex, 1);

        let targetIndex;
        if (
          over?.id === 'assigned-empty' ||
          (over?.id &&
            typeof over.id === 'string' &&
            over.id.startsWith('group-empty-'))
        ) {
          targetIndex =
            overContainer === 'assigned' ? 0 : targetContainer.length;
        } else {
          targetIndex = targetContainer.findIndex(
            (field) => field.id === Number(over.id),
          );
          if (targetIndex < 0) targetIndex = targetContainer.length;
        }

        if (overContainer === 'group') {
          targetContainer.splice(targetIndex, 0, {
            ...movedField,
            group: over.data.current?.groupId,
          });
        } else {
          targetContainer.splice(targetIndex, 0, {
            ...movedField,
            group: null,
          });

          if (
            overContainer === 'available' &&
            activeContainer !== 'available'
          ) {
            movedToAvailableFieldNames.push(movedField.name);
          }
        }

        // Update local arrays
        if (activeContainer === 'available')
          finalAvailableFields = [...sourceContainer];
        if (activeContainer === 'assigned')
          finalAssignedFields = [...sourceContainer];
        if (activeContainer === 'group') {
          finalAccordionFields = {
            ...finalAccordionFields,
            [active.data.current?.groupId?.toString() || '']: sourceContainer,
          };
        }
        if (overContainer === 'available')
          finalAvailableFields = [...targetContainer];
        if (overContainer === 'assigned')
          finalAssignedFields = [...targetContainer];
        if (overContainer === 'group') {
          finalAccordionFields = {
            ...finalAccordionFields,
            [over.data.current?.groupId?.toString() || '']: targetContainer,
          };
        }

        didChange = true;
      }
    } else if (activeContainer === overContainer) {
      const container =
        activeContainer === 'available'
          ? finalAvailableFields
          : activeContainer === 'assigned'
            ? finalAssignedFields
            : finalAccordionFields[
                active.data.current?.groupId?.toString() || ''
              ] || [];
      const oldIndex = container.findIndex((field) => field.id === active.id);
      let newIndex;
      if (
        (overContainer === 'assigned' && over?.id === 'assigned-empty') ||
        (overContainer === 'group' &&
          over?.id &&
          typeof over.id === 'string' &&
          over.id.startsWith('group-empty-'))
      ) {
        newIndex = overContainer === 'assigned' ? 0 : container.length;
      } else {
        newIndex = container.findIndex((field) => field.id === Number(over.id));
        if (newIndex < 0) newIndex = container.length;
      }

      if (oldIndex !== -1 && newIndex !== -1) {
        const updatedContainer = arrayMove(container, oldIndex, newIndex);

        const containerWithPositions = updatedContainer.map((f, idx) => ({
          ...f,
          position: idx + 1,
        }));
        if (activeContainer === 'available')
          finalAvailableFields = containerWithPositions;
        if (activeContainer === 'assigned')
          finalAssignedFields = containerWithPositions;
        if (activeContainer === 'group') {
          finalAccordionFields = {
            ...finalAccordionFields,
            [active.data.current?.groupId?.toString() || '']:
              containerWithPositions,
          };
        }

        didChange = true;
      }
    }

    const prevAvailableFields = [...availableFields];
    const prevAssignedFields = [...assignedFields];
    const prevAccordionFields = { ...accordionFields };

    if (didChange) {
      const availableIds = new Set(finalAvailableFields.map((f) => f.id));
      const assignedIds = new Set(finalAssignedFields.map((f) => f.id));
      const noGroupCombined = [
        ...finalAvailableFields,
        ...finalAssignedFields,
      ].map((f, i) => ({
        ...f,
        position: i + 1,
      }));
      finalAvailableFields = noGroupCombined.filter((f) =>
        availableIds.has(f.id),
      );
      finalAssignedFields = noGroupCombined.filter((f) =>
        assignedIds.has(f.id),
      );

      Object.keys(finalAccordionFields).forEach((gKey) => {
        finalAccordionFields[gKey] = (finalAccordionFields[gKey] || []).map(
          (f, i) => ({ ...f, position: i + 1 }),
        );
      });

      const bulkPayload: IBulkUpdatePayload[] = [];

      bulkPayload.push(
        ...noGroupCombined.map((f) => ({
          id: f.id,
          tab: currentTab.id,
          group: null,
          is_active: assignedIds.has(f.id),
          position: f.position,
        })),
      );

      Object.keys(finalAccordionFields).forEach((gKey) => {
        const groupIdNum = Number(gKey);
        bulkPayload.push(
          ...finalAccordionFields[gKey].map((f) => ({
            id: f.id,
            tab: currentTab.id,
            group: groupIdNum,
            is_active: true,
            position: f.position,
          })),
        );
      });

      const [_, error] = await handleErrorAsync(async () => {
        return await api.put('/api/dynamic_fields/bulk/', bulkPayload);
      });
      if (error) {
        Toast('error', error.message);
        setAvailableFields(prevAvailableFields);
        setAssignedFields(prevAssignedFields);
        setAccordionFields(prevAccordionFields);
        setIsLoading(false);
        setIsManuallyEditing(false);
        return;
      }

      removeFromVisibleColumns(movedToAvailableFieldNames);
    }

    setAvailableFields(finalAvailableFields);
    setAssignedFields(finalAssignedFields);
    setAccordionFields(finalAccordionFields);

    setDynamicTabs((prevTabs) =>
      prevTabs.map((tab, idx) => {
        if (idx === selectedTab) {
          return {
            ...tab,
            no_groups_dynamic_fields: [
              ...finalAvailableFields.map((field) => ({
                ...field,
                is_active: false,
              })),
              ...finalAssignedFields.map((field) => ({
                ...field,
                is_active: true,
              })),
            ],
            groups: tab.groups?.map((group) => ({
              ...group,
              fields: finalAccordionFields[group.id.toString()] || [],
            })),
          };
        }
        return tab;
      }),
    );

    setIsLoading(false);

    Toast('success', t('Posição alterada com sucesso!'));

    setTimeout(() => setIsManuallyEditing(false), 50);
  };

  const tabChangeHandler = createHandleTabChange(
    dynamicTabs,
    setSelectedTab,
    setAssignedFields,
    setAvailableFields,
  );

  const newTabSubmitHandler = createHandleNewTabSubmit(
    newTabName,
    setNewTabName,
    setIsCreatingNewTab,
    setIsLoadingEdit,
    dynamicTabs,
    selectedIndex,
    setDynamicTabs,
    api,
    handleErrorAsync,
    resetInterfaceState,
  );

  const tabDragEndHandler = createHandleTabDragEnd(
    dynamicTabs,
    setDynamicTabs,
    setSelectedTab,
    setAssignedFields,
    setAvailableFields,
    api,
    handleErrorAsync,
    setIsLoadingEdit,
  );

  const handleDynamicFieldTabs = async () => {
    setIsLoading(true);
    const [fieldTabs, fieldTabsError] = await handleErrorAsync(async () => {
      const { data } = await api.get<DynamicFieldTab[]>(
        `/api/dynamic_field_tabs/?module=${moduleFilter}`,
      );
      return data;
    });

    if (fieldTabsError) {
      Toast('error', fieldTabsError.message);
      setIsLoading(false);
      return;
    }

    setDynamicFieldTabs(fieldTabs);
    setIsLoading(false);
  };

  useEffect(() => {
    if (dynamicTabs.length === 0) return;
    if (selectedTab > dynamicTabs.length - 1) {
      setSelectedTab(dynamicTabs.length - 1);
    } else if (selectedTab < 0) {
      setSelectedTab(0);
    }
  }, [dynamicTabs.length, selectedTab, setSelectedTab]);

  useEffect(() => {
    handleDynamicFieldTabs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleFilter]);

  // Effect to load the fields of the standard tab when mounting the component
  useEffect(() => {
    if (Array.isArray(dynamicFieldTabs) && dynamicFieldTabs.length > 0) {
      setDynamicTabs(dynamicFieldTabs);
      const defaultTab = dynamicFieldTabs[0];
      if (defaultTab) {
        setSelectedTab(defaultTab.position - 1);
        const activeFields = defaultTab.no_groups_dynamic_fields
          .filter((field: DynamicFieldOption) => field.is_active)
          .sort((fieldA, fieldB) => fieldA.position - fieldB.position);
        setAssignedFields(activeFields);
        const inactiveFields = defaultTab.no_groups_dynamic_fields
          .filter((field: DynamicFieldOption) => !field.is_active)
          .sort((fieldA, fieldB) => fieldA.position - fieldB.position);
        setAvailableFields(inactiveFields);
        const initialAccordionFields: Record<string, DynamicFieldOption[]> = {};
        dynamicFieldTabs.forEach((tab) => {
          tab.groups?.forEach((group) => {
            initialAccordionFields[group.id.toString()] = (
              group.fields || []
            ).sort((fieldA, fieldB) => fieldA.position - fieldB.position);
          });
        });
        setAccordionFields(initialAccordionFields);
      }
    }
  }, [dynamicFieldTabs]);

  useEffect(() => {
    if (isManuallyEditing) return;
    if (dynamicTabs.length > 0) {
      // Use the currently selected tab or default to the first tab.
      const currentTab = dynamicTabs[selectedTab] || dynamicTabs[0];

      // Update assignedFields (active fields) and availableFields (inactive fields)
      const activeFields = currentTab.no_groups_dynamic_fields
        .filter((field: DynamicFieldOption) => field.is_active)
        .sort((fieldA, fieldB) => fieldA.position - fieldB.position);
      const inactiveFields = currentTab.no_groups_dynamic_fields
        .filter((field: DynamicFieldOption) => !field.is_active)
        .sort((fieldA, fieldB) => fieldA.position - fieldB.position);
      setAssignedFields(activeFields);
      setAvailableFields(inactiveFields);

      // Recalculate accordion fields for each group of the current tab.
      const newAccordionFields: Record<string, DynamicFieldOption[]> = {};
      currentTab.groups?.forEach((group) => {
        newAccordionFields[group.id.toString()] = (group.fields || []).sort(
          (fieldA, fieldB) => fieldA.position - fieldB.position,
        );
      });
      setAccordionFields(newAccordionFields);
    }
  }, [dynamicTabs, selectedTab, isManuallyEditing]);

  const SortableField = ({
    id,
    label,
    columns,
    container,
    dragOverField,
    groupId,
    field,
  }: {
    id: number | string;
    label: string;
    columns: number;
    container: string;
    dragOverField?: number | null;
    groupId?: number;
    field?: DynamicFieldOption;
  }) => {
    const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({ id, data: { container, groupId } });

    const isEmptyField =
      id === 0 ||
      id === 'available-empty' ||
      id === 'assigned-empty' ||
      (typeof id === 'string' && id.startsWith('group-empty-'));
    const isOver = dragOverField === id;
    const style = {
      transform: transform
        ? `translate(${transform.x}px, ${transform.y}px)`
        : undefined,
      transition:
        transition || 'transform 300ms cubic-bezier(0.25, 0.8, 0.5, 1)',
      opacity: isDragging ? 0.6 : 1,
      gridColumn: `span ${columns}`,
      zIndex: isDragging ? 10 : 'auto',
      border: isOver ? '1px dashed #6ab4ff' : '',
    };

    return (
      <Box
        ref={setNodeRef}
        sx={{
          ...style,
          border: isEmptyField ? '2px dashed #E0E0E0' : style.border,
          borderRadius: '8px',
          padding: '8px',
          backgroundColor: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: isDragging ? '0px 4px 12px rgba(0, 0, 0, 0.15)' : 'none',
          color: isEmptyField ? '#9E9E9E' : 'inherit',
        }}
      >
        {isEmptyField ? (
          label
        ) : (
          <Box
            display="flex"
            gap={1}
            alignItems="center"
            sx={{ width: '100%' }}
          >
            {field?.editable && (
              <DragIndicator
                {...listeners}
                {...attributes}
                sx={{ mt: 2, cursor: 'move', color: 'text.secondary' }}
              />
            )}
            <TextField
              label={label}
              name={label}
              variant="standard"
              fullWidth
              disabled
              slotProps={{
                input: {
                  disabled: true,
                  sx: {
                    '&.MuiInputBase-root.MuiInput-root.Mui-disabled::before': {
                      borderBottomStyle: 'solid',
                    },
                  },
                  endAdornment: (
                    <InputAdornment
                      position="end"
                      sx={{ backgroundColor: '#fff', px: '3px' }}
                    >
                      {field?.editable && (
                        <>
                          <Box
                            component="span"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleChangeOpenEditFieldModal(
                                id,
                                container,
                                groupId,
                              );
                            }}
                            sx={{
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                            }}
                          >
                            <EditOutlined sx={{ color: 'text.secondary' }} />
                          </Box>
                          <Box
                            component="span"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (field) {
                                initializeDeleteField(field);
                              }
                            }}
                            sx={{
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              '&:hover': {
                                backgroundColor: 'rgba(0, 0, 0, 0.04)',
                              },
                            }}
                          >
                            <DeleteOutline sx={{ color: 'text.secondary' }} />
                          </Box>
                        </>
                      )}
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>
        )}
      </Box>
    );
  };

  const SortableTab = ({
    tab,
    onEdit,
    onDelete,
    editingTabId,
    editingTabName,
    onTabNameChange,
    onFinishEditing,
    children,
  }: {
    tab?: DynamicFieldTab;
    onEdit?: () => void;
    onDelete?: () => void;
    editingTabId?: number | null;
    editingTabName?: string;
    onTabNameChange?: (e: ChangeEvent<HTMLInputElement>) => void;
    onFinishEditing?: () => void;
    children?: ReactNode;
  }) => {
    const id = tab ? tab.id : 'new-tab';
    const { attributes, listeners, setNodeRef, transform, transition } =
      useSortable({ id: id, disabled: !tab });
    const modifiedTransform = transform ? { ...transform, y: 0 } : undefined;
    const style = {
      transform: modifiedTransform
        ? `translate(${modifiedTransform.x}px, ${modifiedTransform.y}px)`
        : undefined,
      transition,
      minWidth: 'fit-content',
    };

    if (tab) {
      return (
        <Box ref={setNodeRef} sx={{ ...style }}>
          <Tab
            onClick={(e) => {
              if (editingTabId !== tab.id) {
                tabChangeHandler(e, tab.position);
              }
            }}
            sx={{
              textTransform: 'none',
              color: 'text.primary',
              display: 'flex',
              alignItems: 'center',
              '&.MuiButtonBase-root.MuiTab-root': {
                padding: tab.is_mandatory ? '4px 0 0 0' : 0,
                minHeight: 0,
                minWidth: 0,
              },
            }}
            label={
              editingTabId === tab.id ? (
                <TextField
                  variant="standard"
                  slotProps={{ input: { disableUnderline: true } }}
                  value={editingTabName}
                  onChange={onTabNameChange}
                  autoFocus
                  onBlur={onFinishEditing}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onFinishEditing && onFinishEditing();
                  }}
                />
              ) : (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    minWidth: 0,
                  }}
                >
                  {!tab.is_mandatory && (
                    <DragIndicator
                      sx={{
                        cursor: 'move',
                        color:
                          selectedTabPosition === tab.position
                            ? 'text.primary'
                            : 'text.secondary',
                      }}
                      {...attributes}
                      {...listeners}
                    />
                  )}
                  <Box
                    sx={{
                      minWidth: 0,
                      maxWidth: 140,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      color:
                        selectedTabPosition === tab.position
                          ? 'text.primary'
                          : 'text.secondary',
                    }}
                    title={tab.name}
                  >
                    {tab.name}
                  </Box>
                  {selectedTabPosition === tab.position &&
                    !tab.is_mandatory &&
                    tab.name !== 'Documentos' && (
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          flexShrink: 0,
                        }}
                      >
                        <Box
                          component="span"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit && onEdit();
                          }}
                          sx={{
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <EditOutlined fontSize="small" />
                        </Box>
                        <Box
                          component="span"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete && onDelete();
                          }}
                          sx={{
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <DeleteOutline fontSize="small" />
                        </Box>
                      </Box>
                    )}
                </Box>
              )
            }
            value={tab.position}
          />
        </Box>
      );
    } else {
      return (
        <Box
          ref={setNodeRef}
          sx={{
            minWidth: 'fit-content',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {children}
        </Box>
      );
    }
  };

  const selectedTabPosition = dynamicTabs[selectedTab]?.position || 0;

  const isSelectedFieldAvailable =
    !!fieldSelectedDeletion &&
    availableFields.some((f) => f.id === fieldSelectedDeletion.id);

  if (mdDown) {
    return (
      <WarningDesktop
        description={t(
          'A funcionalidade de campos personalizados está disponível somente na versão desktop.',
        )}
      />
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
      }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <BreadCrumbsHeader
          title={t('Campos personalizados')}
          breadcrumbsLinks={headerBreadcrumbs}
        />
        <Box display="flex" gap={3}>
          <SaveStatusIndicator isLoadingEdit={isLoadingEdit} />

          <Button
            startIcon={<Add />}
            variant="outlined"
            sx={{ textTransform: 'none' }}
            onClick={handleChangeOpenNewGrouperModal}
          >
            {t('Novo agrupador')}
          </Button>
          <Button
            startIcon={<Add />}
            variant="contained"
            sx={{ textTransform: 'none' }}
            onClick={() => setIsCreatingNewTab(true)}
          >
            {t('Nova aba')}
          </Button>
        </Box>
      </Box>
      <DndContext
        collisionDetection={pointerWithin}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <Grid container columns={12} gap={3} columnSpacing={3} rowSpacing={3}>
          <Grid
            size={2.5}
            sx={{
              gap: 2,
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
            }}
          >
            <Button
              ref={anchorRef}
              sx={{
                textTransform: 'none',
                minHeight: '32px',
              }}
              startIcon={<KeyboardArrowDownOutlined />}
              onClick={handleModuleToggle}
              fullWidth
              variant="outlined"
            >
              {options[selectedIndex]?.label}
            </Button>
            <Popper
              sx={{
                width: anchorRef.current
                  ? anchorRef.current.offsetWidth
                  : '200px',
              }}
              open={openModule}
              anchorEl={anchorRef.current}
              role={undefined}
              transition
              disablePortal
            >
              {({ TransitionProps, placement }) => (
                <Grow
                  {...TransitionProps}
                  style={{
                    transformOrigin:
                      placement === 'bottom' ? 'center top' : 'center bottom',
                  }}
                >
                  <Paper elevation={4} sx={{ boxShadow: 6 }}>
                    <ClickAwayListener onClickAway={handleModuleClose}>
                      <MenuList autoFocusItem>
                        {options.map((option, index) => (
                          <MenuItem
                            key={option.label}
                            selected={index === selectedIndex}
                            onClick={(event) =>
                              handleMenuItemClick(event, index)
                            }
                          >
                            {option.label}
                          </MenuItem>
                        ))}
                      </MenuList>
                    </ClickAwayListener>
                  </Paper>
                </Grow>
              )}
            </Popper>
            <Box
              sx={{
                border:
                  dragOverContainer === 'available'
                    ? '1px dashed #6ab4ff'
                    : '1px solid #E0E0E0',
                borderRadius: '12px',
                p: 2,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <SortableContext
                items={
                  availableFields.length
                    ? availableFields.map((field) => field.id)
                    : ['available-empty']
                }
                strategy={rectSortingStrategy}
              >
                <Typography variant="body2" color="textSecondary">
                  {t('Campos disponíveis')}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {t(
                    'Arraste os campos para as colunas ao lado, para definir quais campos serão necessários para cada aba.',
                  )}
                </Typography>

                <Button
                  sx={{ textTransform: 'none' }}
                  fullWidth
                  variant="outlined"
                  onClick={handleChangeOpenNewFieldModal}
                  startIcon={<AddOutlined />}
                  disabled={dynamicTabs[selectedTab]?.is_mandatory}
                >
                  {t('Novo campo')}
                </Button>
                <Box
                  sx={{
                    minHeight: '100px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  {availableFields.length ? (
                    availableFields.map((field) => (
                      <SortableField
                        key={field.id}
                        id={field.id}
                        label={field.name}
                        columns={field.columns_count * 4}
                        container="available"
                        dragOverField={dragOverField}
                        field={field}
                      />
                    ))
                  ) : (
                    <SortableField
                      id="available-empty"
                      label={t('Arraste campos aqui')}
                      columns={12}
                      container="available"
                      dragOverField={dragOverField}
                    />
                  )}
                </Box>
              </SortableContext>
            </Box>
          </Grid>
          <Grid
            size={9.5}
            display="flex"
            flexDirection="column"
            gap={4}
            marginBottom={4}
          >
            <TabContext value={selectedTab || 0}>
              <DndContext
                collisionDetection={closestCenter}
                onDragEnd={tabDragEndHandler}
              >
                {dynamicTabs.length > 0 ? (
                  <SortableContext
                    items={dynamicTabs ? dynamicTabs.map((tab) => tab.id) : []}
                    strategy={rectSortingStrategy}
                  >
                    <TabList
                      onChange={tabChangeHandler}
                      variant="scrollable"
                      scrollButtons="auto"
                      sx={{
                        '& .MuiTabs-flexContainer': { gap: '34px' },
                        minHeight: '38px',
                      }}
                    >
                      {dynamicTabs.map((tab) => {
                        return (
                          <SortableTab
                            key={tab.id}
                            tab={tab}
                            onEdit={() =>
                              startEditingTab(
                                tab,
                                setEditingTabId,
                                setEditingTabName,
                              )
                            }
                            onDelete={() =>
                              initializeDeleteTab(
                                tab,
                                setTabSelectedDeletion,
                                setIsOpenDeleteTab,
                              )
                            }
                            editingTabId={editingTabId}
                            editingTabName={editingTabName}
                            onTabNameChange={(e) =>
                              setEditingTabName(e.target.value)
                            }
                            onFinishEditing={() =>
                              finishEditingTab(
                                tab,
                                editingTabName,
                                setEditingTabId,
                                setEditingTabName,
                                setIsLoadingEdit,
                                setDynamicTabs,
                                api,
                                handleErrorAsync,
                              )
                            }
                          />
                        );
                      })}
                      {isCreatingNewTab && (
                        <SortableTab>
                          <TextField
                            variant="standard"
                            value={newTabName}
                            onChange={(e) => {
                              const value = e.target.value;
                              if (value.length <= 50) {
                                setNewTabName(value);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') newTabSubmitHandler();
                            }}
                            onBlur={newTabSubmitHandler}
                            autoFocus
                            placeholder={t('Nova aba')}
                            fullWidth
                            slotProps={{
                              htmlInput: {
                                maxLength: 50,
                              },
                            }}
                          />
                        </SortableTab>
                      )}
                    </TabList>
                  </SortableContext>
                ) : (
                  <Skeleton
                    sx={{ bgcolor: 'background.default' }}
                    animation="wave"
                    variant="rectangular"
                    height={40}
                    width="100%"
                  />
                )}
              </DndContext>
              {dynamicTabs.length > 0 ? (
                <>
                  <Box
                    sx={{
                      border:
                        dragOverContainer === 'assigned'
                          ? '1px dashed #6ab4ff'
                          : '',
                      borderRadius: '12px',
                      p: 2,
                      display: 'grid',
                      gridTemplateColumns: 'repeat(12, 1fr)',
                      gridAutoRows: 'min-content',
                      gridAutoFlow: 'row',
                      gap: 2,
                      minHeight: '200px',
                    }}
                  >
                    {dynamicTabs[selectedTab]?.is_mandatory && (
                      <Box
                        sx={{
                          gridColumn: 'span 12',
                          display: 'flex',
                          justifyContent: 'center',
                          alignContent: 'center',
                          gap: 1,
                          opacity: 0.7,
                          my: 2,
                        }}
                        color="text.secondary"
                      >
                        <ErrorOutline fontSize="small" />

                        <Typography
                          variant="body2"
                          sx={{ fontStyle: 'italic' }}
                        >
                          {t(
                            'Não é possível adicionar ou remover campos porque esta é uma aba fixa.',
                          )}
                        </Typography>
                      </Box>
                    )}

                    <SortableContext
                      items={
                        assignedFields.length
                          ? assignedFields.map((field) => field.id)
                          : ['assigned-empty']
                      }
                      strategy={rectSortingStrategy}
                    >
                      {assignedFields.length > 0
                        ? assignedFields.map((field) => {
                            return (
                              <SortableField
                                key={field.id}
                                id={field.id}
                                label={field.name}
                                columns={field.columns_count * 4}
                                container="assigned"
                                dragOverField={dragOverField}
                                field={field}
                              />
                            );
                          })
                        : !dynamicTabs[selectedTab]?.is_mandatory && (
                            <SortableField
                              id="assigned-empty"
                              label={t('Arraste campos aqui')}
                              columns={12}
                              container="assigned"
                              dragOverField={dragOverField}
                            />
                          )}
                    </SortableContext>
                  </Box>
                  {dynamicTabs[selectedTab]?.groups?.map(
                    (group: DynamicFieldGroup) => (
                      <Accordion
                        key={group.id}
                        disableGutters
                        elevation={0}
                        sx={{ '&:before': { display: 'none' } }}
                      >
                        <AccordionSummary
                          expandIcon={<ExpandMore color="primary" />}
                          sx={{
                            flexDirection: 'row-reverse',
                            p: 0,
                            '.MuiAccordionSummary-content': {
                              justifyContent: 'space-between',
                              m: '0',
                              alignItems: 'center',
                            },
                          }}
                        >
                          <Box
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                            width="100%"
                            gap={2}
                          >
                            <Typography color="primary" variant="subtitle2">
                              {group.name}
                            </Typography>
                            {!group.is_mandatory && (
                              <Box display="flex">
                                <Box
                                  component="span"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleChangeOpenEditGrouperModal(group.id);
                                  }}
                                  sx={{
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    '&:hover': {
                                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                                    },
                                  }}
                                >
                                  <EditOutlined
                                    fontSize="small"
                                    sx={{ color: 'text.secondary' }}
                                  />
                                </Box>
                                <Box
                                  component="span"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    initializeDeleteGroup(group);
                                  }}
                                  sx={{
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    '&:hover': {
                                      backgroundColor: 'rgba(0, 0, 0, 0.04)',
                                    },
                                  }}
                                >
                                  <DeleteOutline
                                    fontSize="small"
                                    sx={{ color: 'text.secondary' }}
                                  />
                                </Box>
                              </Box>
                            )}
                          </Box>
                        </AccordionSummary>
                        <AccordionDetails sx={{ p: 0 }}>
                          <SortableContext
                            items={(() => {
                              const fields =
                                dynamicTabs[selectedTab]?.groups?.find(
                                  (g) => g.id === group.id,
                                )?.fields ?? [];
                              if (fields.length > 0) {
                                return fields.map(
                                  (field) => field.id as string | number,
                                );
                              }
                              return [`group-empty-${group.id}`] as Array<
                                string | number
                              >;
                            })()}
                            strategy={rectSortingStrategy}
                          >
                            <Box
                              sx={{
                                border:
                                  dragOverContainer === 'group' &&
                                  draggingField &&
                                  group.id === draggingField.group
                                    ? '1px dashed #6ab4ff'
                                    : '',
                                borderRadius: '12px',
                                p: 2,
                                display: 'grid',
                                gridTemplateColumns: 'repeat(12, 1fr)',
                                gridAutoRows: 'min-content',
                                gridAutoFlow: 'row',
                                gap: 2,
                              }}
                            >
                              {(() => {
                                const groupFields =
                                  dynamicTabs[selectedTab]?.groups?.find(
                                    (g) => g.id === group.id,
                                  )?.fields ?? [];
                                if (groupFields.length > 0) {
                                  return (
                                    <>
                                      {groupFields.map(
                                        (field: DynamicFieldOption) => (
                                          <SortableField
                                            key={field.id}
                                            id={field.id}
                                            label={field.name}
                                            columns={field.columns_count * 4}
                                            container="group"
                                            dragOverField={dragOverField}
                                            groupId={group.id}
                                            field={field}
                                          />
                                        ),
                                      )}
                                    </>
                                  );
                                } else {
                                  return (
                                    <SortableField
                                      id={`group-empty-${group.id}`}
                                      label={t('Arraste campos aqui')}
                                      columns={12}
                                      container="group"
                                      dragOverField={dragOverField}
                                      groupId={group.id}
                                    />
                                  );
                                }
                              })()}
                            </Box>
                          </SortableContext>
                        </AccordionDetails>
                      </Accordion>
                    ),
                  )}
                </>
              ) : (
                <Skeleton
                  sx={{ bgcolor: 'background.default' }}
                  animation="wave"
                  variant="rectangular"
                  height={300}
                  width="100%"
                />
              )}
            </TabContext>
          </Grid>
        </Grid>
        <DragOverlay>
          {draggingField ? (
            <Box
              sx={{
                border: '1px solid #E0E0E0',
                borderRadius: '8px',
                padding: '8px',
                backgroundColor: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
                opacity: 0.9,
                width:
                  draggingField &&
                  draggingField.id &&
                  availableFields.some((field) => field.id === draggingField.id)
                    ? `${(draggingField.columns_count / 12) * 800}%`
                    : '300px',
              }}
            >
              {draggingField.name}
            </Box>
          ) : null}
        </DragOverlay>
      </DndContext>
      <NewField
        open={openNewField}
        handleClose={handleChangeOpenNewFieldModal}
        editField={editField}
        dynamicTabs={dynamicTabs}
        setDynamicTabs={setDynamicTabs}
        setAssignedFields={setAssignedFields}
        setAvailableFields={setAvailableFields}
        setAccordionFields={setAccordionFields}
      />
      <NewGrouper
        open={openNewGrouper}
        handleClose={handleChangeOpenNewGrouperModal}
        editGrouper={editGrouper}
        dynamicTabs={dynamicTabs}
        setDynamicTabs={setDynamicTabs}
      />
      <ModalDefault
        isOpen={isOpenDeleteTab}
        onClose={() => setIsOpenDeleteTab(false)}
        src={attention}
        primaryButtonProps={{
          variant: 'outlined',
          onClick: () =>
            tabSelectedDeletion &&
            deleteTab(
              tabSelectedDeletion,
              setIsLoadingEdit,
              setDynamicTabs,
              setIsOpenDeleteTab,
              api,
              handleErrorAsync,
            ),
        }}
        secondaryButtonProps={{
          variant: 'contained',
          onClick: () => setIsOpenDeleteTab(false),
        }}
        title={
          t('Você realmente deseja excluir a aba') +
          ` ${tabSelectedDeletion?.name}?`
        }
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
      <ModalDefault
        isOpen={isOpenDeleteGroup}
        onClose={() => setIsOpenDeleteGroup(false)}
        src={attention}
        primaryButtonProps={{
          variant: 'outlined',
          onClick: () =>
            groupSelectedDeletion &&
            deleteGrouper(
              groupSelectedDeletion,
              setIsLoadingEdit,
              setDynamicTabs,
              setIsOpenDeleteGroup,
              api,
              handleErrorAsync,
            ),
        }}
        secondaryButtonProps={{
          variant: 'contained',
          onClick: () => setIsOpenDeleteGroup(false),
        }}
        title={
          t('Você realmente deseja excluir o agrupador') +
          ` ${groupSelectedDeletion?.name}?`
        }
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
      <ModalDefault
        isOpen={isOpenDeleteOptionField}
        onClose={() => setIsOpenDeleteOptionField(false)}
        src={attention_blue}
        {...(!isSelectedFieldAvailable
          ? {
              primaryButtonProps: {
                variant: 'outlined',
                onClick: () => {
                  if (fieldSelectedDeletion) {
                    const activeContainer =
                      fieldSelectedDeletion.group !== null &&
                      fieldSelectedDeletion.group !== undefined
                        ? 'group'
                        : 'assigned';

                    const fakeEvent = {
                      active: {
                        id: fieldSelectedDeletion.id,
                        data: {
                          current: {
                            container: activeContainer,
                            groupId: fieldSelectedDeletion.group,
                          },
                        },
                      },
                      over: {
                        id: 'available-empty',
                        data: { current: { container: 'available' } },
                      },
                    } as unknown as DragEndEvent;

                    handleDragEnd(fakeEvent);
                    setIsOpenDeleteOptionField(false);
                    setFieldSelectedDeletion(null);
                  }
                },
              },
              primaryTextButton: t('Mover para campos disponíveis'),
            }
          : {})}
        secondaryButtonProps={{
          variant: 'contained',
          onClick: handleOpenDeleteConfirmationModal,
        }}
        title={t('Exclusão do campo!')}
        subtitle={t(
          'Excluir o campo apaga todo o histórico de dados, sem possibilidade de recuperação. Mover para campos disponíveis apenas oculta o campo da tela, mantendo os dados salvos.',
        )}
        secondaryTextButton={t('Excluir')}
      />
      <ModalDefault
        isOpen={isOpenDeleteField}
        onClose={() => setIsOpenDeleteField(false)}
        src={completing}
        secondaryButtonProps={{
          onClick: () => {
            fieldSelectedDeletion &&
              deleteField(
                fieldSelectedDeletion,
                setIsLoadingEdit,
                setDynamicTabs,
                setAvailableFields,
                setAssignedFields,
                setAccordionFields,
                setIsOpenDeleteField,
                api,
                handleErrorAsync,
              );
          },
          disabled: deleteConfirmationText.toLowerCase() !== 'excluir',
          variant: 'contained',
        }}
        title={t('Confirmação de exclusão!')}
        subtitle={t(
          'Para garantir que você deseja mesmo excluir, digite a palavra EXCLUIR e clique em confirmar.',
        )}
        secondaryTextButton={t('Confirmar')}
      >
        <TextField
          sx={{ my: 4 }}
          variant="standard"
          placeholder="Digite aqui"
          fullWidth
          onChange={(e) => setDeleteConfirmationText(e.target.value)}
          value={deleteConfirmationText}
        />
      </ModalDefault>
    </Box>
  );
}
