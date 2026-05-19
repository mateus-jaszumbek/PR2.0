import React from 'react';
import { useTranslation } from 'react-i18next';

import { ICommunication } from '@/types/api/communications';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Paper,
  Box,
} from '@mui/material';

interface TableBaseProps<RowType = TableRowType> {
  row?: RowType;
  rows?: RowType[];
  columns: string[];
  columnMapping: { [key: string]: string };
  actions:
    | ((row: RowType) => { [key: string]: JSX.Element })
    | { [key: string]: JSX.Element };
  title?: string;
}

export type TableRowType = ICommunication | Record<string, any>;

type TableRowProps = Omit<TableBaseProps, 'rows' | 'title' | 'actions'> & {
  actions: { [key: string]: JSX.Element };
  row: TableRowType;
};

type TableProps = Omit<TableBaseProps, 'row' | 'actions'> & {
  actions: (row: TableRowType) => { [key: string]: JSX.Element };
  rows: TableRowType[];
};

export const CustomTableRow = ({
  row,
  columns,
  columnMapping,
  actions,
}: TableRowProps) => {
  const { t } = useTranslation();
  const moduleTranslationMap: Record<string, string> = {
    analysis: t('Análises'),
    contracts: t('Contratos'),
    customers: t('Clientes'),
  };

  return (
    <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
      {columns.map((col) => {
        const rawValue = (row as Record<string, any>)[columnMapping[col]];
        const isModuleColumn = columnMapping[col] === 'module';
        const displayValue = isModuleColumn
          ? moduleTranslationMap[String(rawValue)] || String(rawValue || '')
          : String(rawValue ?? '');
        return (
          <TableCell
            key={col}
            align="left"
            sx={{ p: '6px 12px', width: 'auto', whiteSpace: 'nowrap' }}
          >
            <Typography
              sx={
                isModuleColumn
                  ? {
                      borderRadius: '16px',
                      border: '1px solid',
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      fontWeight: 500,
                      padding: '4px 10px',
                      width: 'fit-content',
                    }
                  : {}
              }
              variant="body2"
            >
              {displayValue}
            </Typography>
            {actions[col]}
          </TableCell>
        );
      })}
    </TableRow>
  );
};

const CustomTable = ({
  title,
  rows,
  columns,
  columnMapping,
  actions,
}: TableProps) => {
  const { t } = useTranslation();

  return (
    <Box>
      {title && (
        <Typography variant="h6" sx={{ marginBottom: 2 }}>
          {t(title)}
        </Typography>
      )}
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: { xs: 0, sm: 650 } }} aria-label="simple table">
          <TableHead>
            <TableRow>
              {columns.map((col: string) => {
                return (
                  <TableCell
                    align="left"
                    key={col}
                    sx={{
                      color: 'text.secondary',
                      paddingBottom: '6px',
                      paddingLeft: '12px',
                      width: 'auto',
                      whiteSpace: 'nowrap',
                      p: 1,
                    }}
                  >
                    {t(col)}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, idx) => (
              <CustomTableRow
                key={
                  row && row.id !== undefined
                    ? `${row.name ?? 'row'}-${row.id}`
                    : `row-${idx}`
                }
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                actions={actions(row)}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default CustomTable;
