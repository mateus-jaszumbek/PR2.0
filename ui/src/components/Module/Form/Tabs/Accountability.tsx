'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { format, parseISO } from 'date-fns';
import { useSearchParams } from 'next/navigation';

import ModalDefault from '@/components/Modals/ModalDefault';
import attention from '@/images/attention.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { theme } from '@/theme';
import { decimalOnlySlotProps } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Add, DeleteOutlined, EditOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Select,
  MenuItem,
  TextField,
  IconButton,
  Typography,
  useMediaQuery,
  Divider,
} from '@mui/material';

interface NewRow {
  id: number;
  type: 'INCOME' | 'EXPENSE';
  date: string;
  source: 'CUSTOMER' | 'INTERNAL_SPENDING ';
  description: string;
  value_cents: number;
  contract: number;
  creator: number;
  created_at: string;
  updated_at: string;
}
interface AccountabilityRow extends NewRow {
  isEditing?: boolean;
}

const AccountabilityTab = () => {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const contractId = searchParams.get('id');

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [list, setList] = useState<AccountabilityRow[]>([]);

  const totalIncome = list
    .filter((item) => item.type === 'INCOME')
    .reduce((acc, curr) => acc + (curr.value_cents || 0), 0);
  const totalExpense = list
    .filter((item) => item.type === 'EXPENSE')
    .reduce((acc, curr) => acc + (curr.value_cents || 0), 0);
  const balance = totalIncome - totalExpense;

  const [isOpenDeleteAccountability, setIsOpenDeleteAccountability] =
    useState(false);
  const [idSelectedAccountability, setIdSelectedAccountability] = useState<
    number | null
  >(null);

  const [adding, setAdding] = useState(false);
  const [newRow, setNewRow] = useState({
    type: '',
    date: '',
    source: '',
    description: '',
    value_cents: '',
  });
  const [editRowId, setEditRowId] = useState<number | null>(null);
  const [editRowData, setEditRowData] = useState<Partial<AccountabilityRow>>(
    {},
  );

  const [editingMobileRow, setEditingMobileRow] =
    useState<Partial<AccountabilityRow> | null>(null);

  const parseBRToCents = (input: string) => {
    let valueStr = String(input).trim();
    if (
      valueStr.includes(',') ||
      ((valueStr.match(/\./g) || []).length === 1 &&
        valueStr.indexOf('.') < valueStr.length - 3)
    ) {
      valueStr = valueStr.replace(/\./g, '').replace(',', '.');
      const floatValue = parseFloat(valueStr);
      if (isNaN(floatValue)) return 0;
      return Math.round(floatValue * 100);
    }
    const numericValue = Number(valueStr);
    if (isNaN(numericValue)) return 0;
    return Math.round(numericValue * 100);
  };

  const getEditValueCents = (value: string | undefined | number) => {
    if (value === undefined || value === null || value === '') return '';
    if (typeof value === 'string') return value;
    return (Number(value) / 100).toFixed(2).replace('.', ',');
  };

  const handleAddRow = () => {
    setAdding(true);
  };

  const handleChangeNewRow = (field: keyof NewRow, value: string) => {
    setNewRow((prev) => ({ ...prev, [field]: value }));
  };

  const formatDateToDisplay = (dateString: string) => {
    return format(parseISO(dateString), 'dd/MM/yyyy');
  };

  const handleSaveNewRow = async () => {
    const payload = {
      type: newRow.type === 'Receita' ? 'INCOME' : 'EXPENSE',
      date: newRow.date,
      source: newRow.source === 'Cliente' ? 'CUSTOMER' : 'INTERNAL_SPENDING',
      description: newRow.description,
      value_cents: parseBRToCents(newRow.value_cents),
      contract: contractId,
    };

    const [response, error] = await handleErrorAsync(async () => {
      return await api.post('/api/contracts_accountabilities/', payload);
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Prestação criada com sucesso!'));
    setList((prev) => [...prev, response.data]);
    setNewRow({
      type: '',
      date: '',
      source: '',
      description: '',
      value_cents: '',
    });
    setAdding(false);
  };

  const handleEditClick = (row: AccountabilityRow) => {
    if (mdDown) {
      setEditingMobileRow({ ...row });
    } else {
      setEditRowId(row.id);
      setEditRowData({ ...row });
    }
  };

  const handleMobileEditChange = (
    field: keyof AccountabilityRow,
    value: any,
  ) => {
    setEditingMobileRow((prev) => ({ ...prev, [field]: value }));
  };

  const handleUnifiedEditSave = async (
    rowData: Partial<AccountabilityRow> | null,
    resetEdit: () => void,
  ) => {
    if (!rowData || !rowData.id) return;
    const payload = {
      type: rowData.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
      date: rowData.date ? rowData.date : '',
      source: rowData.source === 'CUSTOMER' ? 'CUSTOMER' : 'INTERNAL_SPENDING',
      description: rowData.description,
      value_cents:
        typeof rowData.value_cents === 'string'
          ? parseBRToCents(rowData.value_cents)
          : Number(rowData.value_cents || 0),
      contract: contractId,
    };
    const [response, error] = await handleErrorAsync(async () => {
      return await api.put(
        `/api/contracts_accountabilities/${rowData.id}/`,
        payload,
      );
    });
    if (error) {
      Toast('error', error.message);
      return;
    }
    Toast('success', t('Prestação atualizada com sucesso!'));
    setList((prev) =>
      prev.map((item) => (item.id === rowData.id ? response.data : item)),
    );
    resetEdit();
  };

  const handleMobileEditCancel = () => {
    setEditingMobileRow(null);
  };

  const handleEditChange = (field: keyof AccountabilityRow, value: any) => {
    setEditRowData((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditSave = () => {
    handleUnifiedEditSave(editRowData, () => {
      setEditRowId(null);
      setEditRowData({});
    });
  };

  const handleMobileEditSave = () => {
    handleUnifiedEditSave(editingMobileRow, () => {
      setEditingMobileRow(null);
    });
  };

  const handleAccountabilityDelete = async () => {
    if (!idSelectedAccountability) return;
    const [_, error] = await handleErrorAsync(async () => {
      await api.delete(
        `/api/contracts_accountabilities/${idSelectedAccountability}/`,
      );
    });
    if (error) {
      Toast('error', error.message);
      return;
    }
    Toast('success', t('Prestação removida com sucesso!'));
    setList((prev) =>
      prev.filter((item) => item.id !== idSelectedAccountability),
    );
    setIsOpenDeleteAccountability(false);
    setIdSelectedAccountability(null);
  };

  const handleEditCancel = () => {
    setEditRowId(null);
    setEditRowData({});
  };

  const handleCancelNewRow = () => {
    setNewRow({
      type: '',
      date: '',
      source: '',
      description: '',
      value_cents: '',
    });
    setAdding(false);
  };

  useEffect(() => {
    async function fetchContractsAccountabilitiesData() {
      const [data, error] = await handleErrorAsync(async () => {
        const response = await api.get(
          `/api/contracts_accountabilities/?contract=${contractId}`,
        );
        return response;
      });

      if (error) {
        Toast('error', error.message);
        return;
      }

      setList(data.data);
    }
    fetchContractsAccountabilitiesData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Box sx={{ height: '100%' }}>
      <Button
        startIcon={<Add />}
        color="primary"
        variant="contained"
        sx={{ width: mdDown ? '100%' : 'fit-content', mb: 2 }}
        onClick={handleAddRow}
        disabled={adding}
      >
        Nova Prestação
      </Button>

      {list.length === 0 && !adding ? (
        <Box sx={{ p: 2, textAlign: 'center' }}>
          <Typography variant="body2" color="textSecondary">
            {t('Ainda não existem prestações cadastradas')}
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            height: 'calc(100% - 64px)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          {mdDown ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {adding && !editingMobileRow && (
                <Box
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    p: 2,
                    borderRadius: 3,
                    gap: 2,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Select
                    value={newRow.type}
                    onChange={(e) => handleChangeNewRow('type', e.target.value)}
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 100 }}
                  >
                    <MenuItem value="">Tipo</MenuItem>
                    <MenuItem value="Receita">Receita</MenuItem>
                    <MenuItem value="Despesa">Despesa</MenuItem>
                  </Select>
                  <TextField
                    type="date"
                    value={newRow.date}
                    onChange={(e) => handleChangeNewRow('date', e.target.value)}
                    size="small"
                    sx={{ minWidth: 120 }}
                  />
                  <Select
                    value={newRow.source}
                    onChange={(e) =>
                      handleChangeNewRow('source', e.target.value)
                    }
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 120 }}
                  >
                    <MenuItem value="">Origem</MenuItem>
                    <MenuItem value="Cliente">Cliente</MenuItem>
                    <MenuItem value="Gastos internos">Gastos internos</MenuItem>
                  </Select>
                  <TextField
                    value={newRow.description}
                    onChange={(e) =>
                      handleChangeNewRow('description', e.target.value)
                    }
                    size="small"
                    placeholder="Descrição"
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    fullWidth
                    value={newRow.value_cents}
                    placeholder="Valor"
                    onChange={(e) =>
                      handleChangeNewRow('value_cents', e.target.value)
                    }
                    size="small"
                    slotProps={decimalOnlySlotProps}
                  />
                  <Box display="flex" justifyContent="space-between" gap={2}>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleSaveNewRow}
                    >
                      Salvar
                    </Button>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={handleCancelNewRow}
                    >
                      Cancelar
                    </Button>
                  </Box>
                </Box>
              )}
              {editingMobileRow && (
                <Box
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    p: 2,
                    borderRadius: 3,
                    gap: 2,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Select
                    value={editingMobileRow.type || ''}
                    onChange={(e) =>
                      handleMobileEditChange('type', e.target.value)
                    }
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 100 }}
                  >
                    <MenuItem value="">Tipo</MenuItem>
                    <MenuItem value="INCOME">Receita</MenuItem>
                    <MenuItem value="EXPENSE">Despesa</MenuItem>
                  </Select>
                  <TextField
                    type="date"
                    value={editingMobileRow.date}
                    onChange={(e) =>
                      handleMobileEditChange('date', e.target.value)
                    }
                    size="small"
                    sx={{ minWidth: 120 }}
                  />
                  <Select
                    value={editingMobileRow.source || ''}
                    onChange={(e) =>
                      handleMobileEditChange('source', e.target.value)
                    }
                    displayEmpty
                    size="small"
                    sx={{ minWidth: 120 }}
                  >
                    <MenuItem value="">Origem</MenuItem>
                    <MenuItem value="CUSTOMER">Cliente</MenuItem>
                    <MenuItem value="INTERNAL_SPENDING">
                      Gastos internos
                    </MenuItem>
                  </Select>
                  <TextField
                    fullWidth
                    value={editingMobileRow.value_cents}
                    placeholder="Valor"
                    onChange={(e) =>
                      handleMobileEditChange('value_cents', e.target.value)
                    }
                    size="small"
                    slotProps={decimalOnlySlotProps}
                  />
                  <TextField
                    value={editingMobileRow.description || ''}
                    onChange={(e) =>
                      handleMobileEditChange('description', e.target.value)
                    }
                    size="small"
                    placeholder="Descrição"
                    sx={{ flex: 1 }}
                  />
                  <Box display="flex" justifyContent="space-between" gap={2}>
                    <Button
                      fullWidth
                      variant="contained"
                      onClick={handleMobileEditSave}
                    >
                      Salvar
                    </Button>
                    <Button
                      fullWidth
                      variant="outlined"
                      onClick={handleMobileEditCancel}
                    >
                      Cancelar
                    </Button>
                  </Box>
                </Box>
              )}
              {list.map((row, idx) => (
                <Box
                  key={idx}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    p: 2,
                    borderRadius: 3,
                    gap: 1,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        backgroundColor:
                          row.type === 'INCOME' ? '#d8eee2' : '#f2d3d4',
                        color: row.type === 'INCOME' ? '#3CAC6F' : '#BF2228',
                        px: 2,
                        py: 0.5,
                        borderRadius: 3,
                      }}
                    >
                      {row.type === 'INCOME' ? 'Receita' : 'Despesa'}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <IconButton
                        sx={{ p: 0 }}
                        onClick={() => setEditingMobileRow({ ...row })}
                        disabled={!!editingMobileRow || adding}
                      >
                        <EditOutlined />
                      </IconButton>
                      <IconButton
                        sx={{ p: 0 }}
                        onClick={() => {
                          setIdSelectedAccountability(row.id);
                          setIsOpenDeleteAccountability(true);
                        }}
                      >
                        <DeleteOutlined />
                      </IconButton>
                    </Box>
                  </Box>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography variant="body2">Data</Typography>
                    <Typography variant="body2">
                      {formatDateToDisplay(row.date)}
                    </Typography>
                  </Box>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography variant="body2">Origem</Typography>
                    <Typography variant="body2">
                      {row.source === 'CUSTOMER'
                        ? 'Cliente'
                        : 'Gastos internos'}
                    </Typography>
                  </Box>
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography variant="body2">Descrição</Typography>
                    <Typography variant="body2">{row.description}</Typography>
                  </Box>
                  <Divider />
                  <Box
                    display="flex"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography variant="body2">Valor</Typography>
                    <Typography variant="body2">
                      {`R$ ${(row.value_cents / 100).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ px: 1, pb: 0.75, color: 'text.secondary' }}>
                    Tipo
                  </TableCell>
                  <TableCell sx={{ px: 1, pb: 0.75, color: 'text.secondary' }}>
                    Data
                  </TableCell>
                  <TableCell sx={{ px: 1, pb: 0.75, color: 'text.secondary' }}>
                    Origem
                  </TableCell>
                  <TableCell sx={{ px: 1, pb: 0.75, color: 'text.secondary' }}>
                    Descrição
                  </TableCell>
                  <TableCell sx={{ px: 1, pb: 0.75, color: 'text.secondary' }}>
                    Valor
                  </TableCell>
                  <TableCell></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {list.map((row, idx) => {
                  const isEditing = editRowId === row.id;
                  const rowType = row.type === 'INCOME' ? 'Receita' : 'Despesa';
                  const rowSource =
                    row.source === 'CUSTOMER' ? 'Cliente' : 'Gastos internos';

                  return (
                    <TableRow key={idx}>
                      {isEditing ? (
                        <>
                          <TableCell>
                            <Select
                              value={editRowData.type || ''}
                              onChange={(e) =>
                                handleEditChange('type', e.target.value)
                              }
                              size="small"
                            >
                              <MenuItem value="INCOME">Receita</MenuItem>
                              <MenuItem value="EXPENSE">Despesa</MenuItem>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <TextField
                              type="date"
                              value={editRowData.date}
                              onChange={(e) =>
                                handleEditChange('date', e.target.value)
                              }
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={editRowData.source || ''}
                              onChange={(e) =>
                                handleEditChange('source', e.target.value)
                              }
                              size="small"
                            >
                              <MenuItem value="CUSTOMER">Cliente</MenuItem>
                              <MenuItem value="INTERNAL_SPENDING">
                                Gastos internos
                              </MenuItem>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <TextField
                              value={editRowData.description || ''}
                              onChange={(e) =>
                                handleEditChange('description', e.target.value)
                              }
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <TextField
                              fullWidth
                              value={getEditValueCents(editRowData.value_cents)}
                              placeholder="Valor"
                              onChange={(e) =>
                                handleEditChange('value_cents', e.target.value)
                              }
                              size="small"
                              slotProps={decimalOnlySlotProps}
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              color="success"
                              size="small"
                              onClick={handleEditSave}
                            >
                              Salvar
                            </Button>
                          </TableCell>
                          <TableCell>
                            <Button
                              color="error"
                              size="small"
                              onClick={handleEditCancel}
                            >
                              Cancelar
                            </Button>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>{rowType}</TableCell>
                          <TableCell>{formatDateToDisplay(row.date)}</TableCell>
                          <TableCell>{rowSource}</TableCell>
                          <TableCell>{row.description}</TableCell>
                          <TableCell>
                            {`R$ ${(row.value_cents / 100).toLocaleString(
                              'pt-BR',
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              },
                            )}`}
                          </TableCell>
                          <TableCell>
                            <IconButton onClick={() => handleEditClick(row)}>
                              <EditOutlined />
                            </IconButton>
                          </TableCell>
                          <TableCell>
                            <IconButton
                              onClick={() => {
                                setIdSelectedAccountability(row.id);
                                setIsOpenDeleteAccountability(true);
                              }}
                            >
                              <DeleteOutlined />
                            </IconButton>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                })}
                {adding && (
                  <TableRow>
                    <TableCell>
                      <Select
                        value={newRow.type}
                        onChange={(e) =>
                          handleChangeNewRow('type', e.target.value)
                        }
                        displayEmpty
                        size="small"
                        sx={{ minWidth: 100 }}
                      >
                        <MenuItem value="">Selecione</MenuItem>
                        <MenuItem value="Receita">Receita</MenuItem>
                        <MenuItem value="Despesa">Despesa</MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TextField
                        type="date"
                        value={newRow.date}
                        onChange={(e) =>
                          handleChangeNewRow('date', e.target.value)
                        }
                        size="small"
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={newRow.source}
                        onChange={(e) =>
                          handleChangeNewRow('source', e.target.value)
                        }
                        displayEmpty
                        size="small"
                        sx={{ minWidth: 100 }}
                      >
                        <MenuItem value="">Selecione</MenuItem>
                        <MenuItem value="Cliente">Cliente</MenuItem>
                        <MenuItem value="Gastos internos">
                          Gastos internos
                        </MenuItem>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TextField
                        value={newRow.description}
                        onChange={(e) =>
                          handleChangeNewRow('description', e.target.value)
                        }
                        size="small"
                        placeholder="Descrição"
                      />
                    </TableCell>
                    <TableCell>
                      <TextField
                        fullWidth
                        value={newRow.value_cents}
                        placeholder="Valor"
                        onChange={(e) =>
                          handleChangeNewRow('value_cents', e.target.value)
                        }
                        size="small"
                        slotProps={decimalOnlySlotProps}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        color="success"
                        size="small"
                        onClick={handleSaveNewRow}
                      >
                        Salvar
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Button
                        color="error"
                        size="small"
                        onClick={handleCancelNewRow}
                      >
                        Cancelar
                      </Button>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {mdDown ? (
            <Box>
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  mb: 1,
                  gap: 2,
                }}
              >
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#d8eee2',
                    color: '#3CAC6F',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                    flex: 1,
                    textAlign: 'center',
                  }}
                >
                  {t('Receita')} R${' '}
                  {(totalIncome / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#f2d3d4',
                    color: '#BF2228',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                    flex: 1,
                    textAlign: 'center',
                  }}
                >
                  {t('Despesa')} R${' '}
                  {(totalExpense / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              </Box>
              <Box>
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#D5DEE6',
                    color: '#2E5C81',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                    width: '100%',
                    textAlign: 'center',
                    fontWeight: 700,
                  }}
                >
                  {t('Saldo')} R${' '}
                  {(balance / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              </Box>
            </Box>
          ) : (
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}
            >
              <Box>
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#d8eee2',
                    color: '#3CAC6F',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                  }}
                >
                  {t('Receita')} R${' '}
                  {(totalIncome / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              </Box>
              <Box>
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#f2d3d4',
                    color: '#BF2228',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                  }}
                >
                  {t('Despesa')} R${' '}
                  {(totalExpense / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              </Box>
              <Box>
                <Typography
                  variant="body2"
                  sx={{
                    backgroundColor: '#D5DEE6',
                    color: '#2E5C81',
                    px: 2,
                    py: 0.5,
                    borderRadius: 3,
                  }}
                >
                  {t('Saldo')} R${' '}
                  {(balance / 100).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </Typography>
              </Box>
            </Box>
          )}
        </Box>
      )}
      <ModalDefault
        isOpen={isOpenDeleteAccountability}
        onClose={() => {
          setIsOpenDeleteAccountability(false);
          setIdSelectedAccountability(null);
        }}
        src={attention}
        primaryButtonProps={{
          onClick: handleAccountabilityDelete,
        }}
        secondaryButtonProps={{
          onClick: () => {
            setIsOpenDeleteAccountability(false);
            setIdSelectedAccountability(null);
          },
        }}
        title={t('Você realmente deseja excluir a prestação')}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </Box>
  );
};

export default AccountabilityTab;
