import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { t } from '@/i18n';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';
import { Add } from '@mui/icons-material';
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
  Button,
  Tooltip,
} from '@mui/material';

export type TableRowType =
  | WorkflowGroup
  | WorkflowStage
  | (WorkflowGroup & { isNew?: boolean; isEditing?: boolean })
  | Record<string, any>;

interface TableBaseProps<RowType = TableRowType> {
  row?: RowType;
  rows?: RowType[];
  columns: string[];
  columnMapping: { [key: string]: string };
  actions:
    | ((row: RowType) => { [key: string]: JSX.Element })
    | { [key: string]: JSX.Element };
  renderCell?: (row: RowType, col: string) => React.ReactNode;
  onNotificationClick?: (row: RowType) => void;
  title?: string;
}

type TableRowProps = Omit<TableBaseProps, 'rows' | 'title' | 'actions'> & {
  actions: { [key: string]: JSX.Element };
  row: TableRowType;
};

type TableProps = Omit<TableBaseProps, 'row' | 'actions'> & {
  actions: (row: TableRowType) => { [key: string]: JSX.Element };
  rows: TableRowType[];
};

function getNotificationButtonLabel(
  row: TableRowType,
  col: string,
  columnMapping: { [key: string]: string },
): string {
  const rowData = row as Record<string, any>;
  if (Array.isArray(rowData.communications) && rowData.communications.length) {
    return 'Notificação';
  }
  const mapped = rowData[columnMapping[col]];
  if (Array.isArray(mapped) && mapped.length) return 'Notificação';
  return 'Criar';
}

const EllipsisTooltip = ({
  children,
  maxWidth = 260,
  disabled,
}: {
  children: React.ReactNode;
  maxWidth?: number;
  disabled?: boolean;
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [overflowing, setOverflowing] = useState(false);
  const [fullText, setFullText] = useState('');

  const updateOverflowState = () => {
    const element = ref.current;
    if (!element) return;
    const currentText = element.textContent ?? '';
    setFullText(currentText);
    setOverflowing(element.scrollWidth > element.clientWidth);
  };

  const handleMouseEnter = () => {
    if (!overflowing) updateOverflowState();
  };

  const content = (
    <span
      ref={ref}
      onMouseEnter={handleMouseEnter}
      style={{
        display: 'inline-block',
        maxWidth,
        verticalAlign: 'top',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );

  if (disabled) return content;

  return (
    <Tooltip
      title={overflowing ? fullText : ''}
      arrow
      placement="bottom-start"
      slotProps={{
        tooltip: {
          sx: {
            maxWidth: 800,
            whiteSpace: 'normal',
            wordBreak: 'break-word',
          },
        },
      }}
      disableHoverListener={!overflowing}
      disableFocusListener={!overflowing}
      disableTouchListener={!overflowing}
    >
      {content}
    </Tooltip>
  );
};

export const CustomTableRow = ({
  row,
  columns,
  columnMapping,
  actions,
  renderCell,
  onNotificationClick,
}: TableRowProps) => {
  return (
    <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
      {columns.map((col) => {
        const isNotificationColName = col === 'Notificação';
        const isGroupColName = col === 'Grupo' && columns.includes('Ativo');
        const value = (row as Record<string, any>)[columnMapping[col]];
        const textValue = value == null ? '' : String(value);
        const renderContent = () => {
          let content: React.ReactNode | undefined;
          if (renderCell) {
            const custom = renderCell(row, col);
            if (custom !== undefined && custom !== null) content = custom;
          }

          if (!content && isNotificationColName) {
            content = (
              <Button
                variant="contained"
                size="small"
                sx={{ minHeight: '24px', px: 2 }}
                onClick={
                  onNotificationClick
                    ? () => onNotificationClick(row as Record<string, any>)
                    : undefined
                }
                startIcon={<Add />}
              >
                {getNotificationButtonLabel(row, col, columnMapping)}
              </Button>
            );
          }

          if (!content) {
            content = <Typography variant="caption">{textValue}</Typography>;
          }

          if (isNotificationColName) return content;

          if (
            (row as { is_last_stage: boolean }).is_last_stage &&
            columnMapping[col] === 'stageName'
          ) {
            return (
              <Box
                display="flex"
                flexDirection="column"
                alignItems="flex-start"
                gap={1}
              >
                <EllipsisTooltip maxWidth={isGroupColName ? 700 : undefined}>
                  {content}
                </EllipsisTooltip>

                <Box
                  p="0 8px"
                  bgcolor="#E77E1E33"
                  color="#E77E1E"
                  borderRadius="100px"
                >
                  <Typography variant="caption">{t('Etapa final')}</Typography>
                </Box>
              </Box>
            );
          }

          return (
            <EllipsisTooltip maxWidth={isGroupColName ? 700 : undefined}>
              {content}
            </EllipsisTooltip>
          );
        };

        return (
          <TableCell
            key={col}
            align="left"
            sx={{
              padding: '12px',
              display: 'table-cell',
            }}
          >
            {renderContent()}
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
  renderCell,
  onNotificationClick,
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
                const hasAtivo = columns.includes('Ativo');
                return (
                  <TableCell
                    align="left"
                    key={col}
                    sx={{
                      color: 'text.secondary',
                      paddingBottom: '6px',
                      paddingLeft: '12px',
                      width:
                        hasAtivo && ['Ativo', 'Editar', 'Deletar'].includes(col)
                          ? 100
                          : 'fit-content',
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
                  row &&
                  (row as { id?: string | number; name?: string }).id !==
                    undefined
                    ? `${(row as { name?: string; id?: string | number }).name ?? 'row'}-${(row as { id?: string | number }).id}`
                    : `row-${idx}`
                }
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                actions={actions(row)}
                renderCell={renderCell}
                onNotificationClick={onNotificationClick}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default CustomTable;
