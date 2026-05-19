'use client';

import { memo, ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  ColumnSettings,
  getInitialVisibleColumns,
  GridData,
  updateLocalStorage,
  VisibleGridColumn,
} from '@/components/CustomDataGrid/util';
import { useAuth } from '@/contexts/AuthContext';
import { ArrowDropDown, ArrowDropUp } from '@mui/icons-material';
import {
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Menu,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableProps,
  TableRow,
  Typography,
} from '@mui/material';

interface ICustomDataGridProps<T extends GridData> extends TableProps {
  data: T[];
  columnsSettings?: ColumnSettings<T>;
  showColumnsFilter?: boolean;
  tableLayout?: 'fixed' | 'auto';
  gridId?: string;
  onClickRow?: (row: T) => void;
  stickyHeader?: boolean;
  onExport?: (visibleColumns: VisibleGridColumn[]) => Promise<void>;
  exportLoading?: boolean;
}

const scrollWidthStyle = {
  '&::-webkit-scrollbar': { display: 'none' },
  msOverflowStyle: 'none',
  scrollbarWidth: 'none',
};

const noWrapStyle = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const CustomDataGrid = <T extends GridData>(props: ICustomDataGridProps<T>) => {
  const {
    data,
    columnsSettings,
    gridId = 'grid',
    tableLayout = 'auto',
    showColumnsFilter = false,
    stickyHeader = false,
    onClickRow,
    onExport,
    exportLoading,
    ...tableProps
  } = props;

  const { user } = useAuth();
  const { t } = useTranslation();

  const localStorageKey = `visible-${gridId}-columns-${user?.membership.company.id}`;

  const [visibleColumns, setVisibleColumns] = useState<VisibleGridColumn[]>(
    () => {
      const state = !!columnsSettings
        ? getInitialVisibleColumns(localStorageKey, columnsSettings)
        : data.flatMap(({ id: _, ...rest }) =>
            Object.keys(rest).map((key) => ({ key, name: key })),
          );

      if (showColumnsFilter) {
        updateLocalStorage(
          localStorageKey,
          state.map(({ key }) => key),
        );
      }
      return state;
    },
  );

  const allKeysRaw: string[] = [
    ...(columnsSettings ? Object.keys(columnsSettings) : []),
    ...data.flatMap(({ id: _omit, ...rest }) => Object.keys(rest)),
  ];

  const uniqueKeysRaw = Array.from(new Set(allKeysRaw));

  const allColumnsExceptId = uniqueKeysRaw.filter((key) => {
    if (data.length === 0) {
      return (
        columnsSettings !== undefined &&
        (key as keyof T) in (columnsSettings as any)
      );
    }
    return (key as keyof T) in data[0] && key !== 'id';
  }) as Array<Exclude<keyof T, 'id'>>;

  const allVisibleColumnsKeys = allColumnsExceptId.filter((column) =>
    visibleColumns.some(({ key }) => key === column),
  ) as Array<Exclude<keyof T, 'id'>>;

  const hasVisibleColumns = allVisibleColumnsKeys.length > 0;

  const handleChangeFilter = (column: VisibleGridColumn) => {
    setVisibleColumns((prev) => {
      const isAlreadyVisible = prev.some(({ key }) => key === column.key);

      if (isAlreadyVisible) {
        const updated = prev.filter(({ key }) => key !== column.key);
        if (showColumnsFilter) {
          updateLocalStorage(
            localStorageKey,
            updated.map(({ key }) => key),
          );
        }
        return updated;
      }

      const updated = [...prev, column];
      if (showColumnsFilter) {
        updateLocalStorage(
          localStorageKey,
          updated.map(({ key }) => key),
        );
      }
      return updated;
    });
  };

  const renderCell = <K extends keyof ColumnSettings<T>>(
    row: T,
    key: K,
    settings?: ColumnSettings<T>[K],
  ): ReactNode => {
    const value = row[key];
    if (settings?.customRender) {
      const rendered = settings.customRender(value, row);
      if (!!rendered) return rendered;
    }
    if (!!value) {
      if (Array.isArray(value) || typeof value === 'object') {
        return String(value);
      }
      return value as ReactNode;
    }
    if (!!settings?.fallbackValue) return settings.fallbackValue;
    return undefined;
  };

  const filterableColumns = columnsSettings
    ? allColumnsExceptId
        .filter((key) => !columnsSettings[key]?.isFixed)
        .map((key) => ({
          key: key as string,
          name: columnsSettings[key]?.label || (key as string),
        }))
    : [];

  return (
    <TableContainer
      component={Paper}
      sx={[
        { maxWidth: '100%', height: 'auto' },
        stickyHeader && { ...scrollWidthStyle, maxHeight: '100%' },
      ]}
    >
      {onExport && (
        <Button
          loading={exportLoading}
          variant="outlined"
          onClick={() => onExport(visibleColumns)}
        >
          📥 {t('Exportar dados')}
        </Button>
      )}
      <Table
        {...tableProps}
        sx={{ tableLayout, height: 'auto', ...tableProps.sx }}
        stickyHeader={stickyHeader}
      >
        <TableHead>
          <TableRow>
            {allVisibleColumnsKeys.map((column) => (
              <TableCell
                {...(columnsSettings?.[column]?.headerCell ?? {})}
                key={String(column)}
                sx={{
                  px: 1,
                  pb: 0.75,
                  color: 'text.secondary',
                  backgroundColor: 'background.paper',
                  ...noWrapStyle,
                  ...columnsSettings?.[column]?.headerCell?.sx,
                }}
              >
                {columnsSettings?.[column]?.label || (column as string)}
              </TableCell>
            ))}

            {showColumnsFilter && (
              <TableCell
                align="right"
                sx={{
                  backgroundColor: 'background.paper',
                  color: 'text.secondary',
                  pb: 0.75,
                  px: 0,
                }}
              >
                <FilterColumnsButton
                  onChange={handleChangeFilter}
                  visibleColumns={visibleColumns}
                  columns={filterableColumns}
                />
              </TableCell>
            )}
          </TableRow>
        </TableHead>

        <TableBody>
          {!hasVisibleColumns && (
            <TableRow>
              <TableCell align="center">
                <Typography sx={{ color: 'text.secondary' }}>
                  {t('Ative ao menos uma coluna para ver os dados!')}
                </Typography>
              </TableCell>
            </TableRow>
          )}

          {hasVisibleColumns &&
            data.map((row) => (
              <TableRow
                key={row.id}
                onClick={() => onClickRow?.(row)}
                sx={{
                  '&:hover, &:active': {
                    boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.2)',
                    transform: 'translateY(-1px)',
                    cursor: 'pointer',
                  },
                  transition: 'all 0.1s ease-in-out',
                }}
              >
                {allVisibleColumnsKeys.map((column) => (
                  <TableCell
                    {...(columnsSettings?.[column]?.cell ?? {})}
                    key={String(column)}
                    sx={{
                      p: 1,
                      ...noWrapStyle,
                      ...columnsSettings?.[column]?.cell?.sx,
                    }}
                  >
                    {renderCell(row, column, columnsSettings?.[column])}
                  </TableCell>
                ))}

                {showColumnsFilter && (
                  <TableCell sx={{ p: 0, width: '93px' }} />
                )}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

interface IFilterColumnsButtonProps {
  columns: Array<VisibleGridColumn>;
  visibleColumns: Array<VisibleGridColumn>;
  onChange: (column: VisibleGridColumn) => void;
}

function FilterColumnsButton(props: IFilterColumnsButtonProps) {
  const { columns, visibleColumns, onChange } = props;
  const { t } = useTranslation();
  const [anchorElement, setAnchorElement] = useState<HTMLElement | null>(null);

  const Icon = anchorElement ? ArrowDropUp : ArrowDropDown;
  const handleClose = () => setAnchorElement(null);

  return (
    <>
      <Button
        endIcon={<Icon />}
        sx={{ textTransform: 'none' }}
        onClick={({ currentTarget }) => setAnchorElement(currentTarget)}
      >
        {t('Colunas')}
      </Button>

      <Menu
        anchorEl={anchorElement}
        open={Boolean(anchorElement)}
        onClose={handleClose}
        slotProps={{
          paper: {
            sx: { boxShadow: '0px 0px 4px rgba(0, 0, 0, 0.3)', px: 2.25 },
          },
        }}
      >
        <FormGroup>
          {columns.map((column) => (
            <FormControlLabel
              key={column.key}
              label={t(column.name)}
              sx={{ color: 'text.secondary' }}
              control={
                <Checkbox
                  checked={visibleColumns.some(({ key }) => key === column.key)}
                  onChange={() => onChange(column)}
                />
              }
            />
          ))}
        </FormGroup>
      </Menu>
    </>
  );
}

export default memo(CustomDataGrid);
