import { ReactNode } from 'react';

import { TableCellProps } from '@mui/material';

export type GridData = { id: string | number };

type CellSettings = {
  headerCell?: Partial<TableCellProps>;
  cell?: Partial<TableCellProps>;
};

export type ColumnSettings<T extends GridData> = {
  [K in Exclude<keyof T, 'id'>]?: {
    label: string;
    fallbackValue?: ReactNode;
    defaultHidden?: boolean;
    isFixed?: boolean;
    customRender?: (value: T[K], row: T) => ReactNode;
  } & CellSettings;
};

export type VisibleGridColumn = {
  key: string;
  name: string;
};

export const getInitialVisibleColumns = <T extends GridData>(
  storageKey: string,
  columnsSettings?: ColumnSettings<T>,
): VisibleGridColumn[] => {
  const stored = localStorage.getItem(storageKey);
  const fixedColumns: VisibleGridColumn[] = [];

  if (columnsSettings) {
    for (const key in columnsSettings) {
      const value = columnsSettings[key as keyof ColumnSettings<T>];
      if (value && value.isFixed) {
        fixedColumns.push({ key, name: value.label || key });
      }
    }
  }

  if (stored) {
    try {
      const parsed = JSON.parse(stored) as string[];

      const storedColumns = parsed.map((key) => {
        const colSettings = columnsSettings?.[key as keyof ColumnSettings<T>];
        return { key, name: colSettings?.label || key };
      });

      const allColumns = [
        ...storedColumns,
        ...fixedColumns.filter(
          (f) => !storedColumns.some((s) => s.key === f.key),
        ),
      ];

      return allColumns;
    } catch {}
  }

  if (!columnsSettings) return [];

  const result: VisibleGridColumn[] = [];
  for (const key in columnsSettings) {
    const value = columnsSettings[key as keyof ColumnSettings<T>];
    if (!value) continue;

    const isFilterVisible =
      value.isFixed ||
      value.defaultHidden === undefined ||
      value.defaultHidden === false;

    if (isFilterVisible) result.push({ key, name: value.label || key });
  }

  return result;
};

export function updateLocalStorage(storageKey: string, visibleKeys: string[]) {
  localStorage.setItem(storageKey, JSON.stringify(visibleKeys));
}

export function removeKeysFromLocalStorage(storageKey: string, keys: string[]) {
  if (!storageKey) return;
  if (keys.length === 0) return;

  const stored = localStorage.getItem(storageKey);
  if (!stored) return;

  const parsed = JSON.parse(stored) as unknown;
  if (!Array.isArray(parsed)) return;

  const filtered = parsed.filter(
    (k): k is string => typeof k === 'string' && !keys.includes(k),
  );

  if (filtered.length === parsed.length) return;

  updateLocalStorage(storageKey, filtered);
}
