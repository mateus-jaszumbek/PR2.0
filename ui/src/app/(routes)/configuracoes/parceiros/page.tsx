'use client';

import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';

import ModalDefault from '@/components/Modals/ModalDefault';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import attention from '@/images/attention.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IApiPagination } from '@/types/api';
import { ICompanyPartner } from '@/types/api/companyPartners';
import { PAGE_SIZE, ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasPermission, hasFullPermissions } from '@/utils/permissions';
import {
  Add,
  DeleteForeverTwoTone,
  EditOutlined,
  KeyboardBackspace,
} from '@mui/icons-material';
import {
  Box,
  Breadcrumbs,
  Button,
  Fab,
  IconButton,
  Pagination,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

interface TableRowProps {
  row: ICompanyPartner;
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: { [key: string]: JSX.Element };
}
interface TableProps {
  title: string;
  rows: ICompanyPartner[];
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: ({ idPartner }: { idPartner: number }) => {
    [key: string]: JSX.Element;
  };
}

const CustomTableRow = ({
  row,
  columns,
  columnMapping,
  actions,
}: TableRowProps) => {
  const { t } = useTranslation();

  return (
    <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
      {columns.map((col) => {
        const rowValue = String(
          (row as any)[columnMapping[col] as keyof ICompanyPartner] ?? '',
        );

        const isContactColumn = col === 'Contatos';
        const isTypeColumn = col === 'Tipo';

        const typeTranslationMap: { [key: string]: string } = {
          partner: t('Corretor'),
          broker: t('Vendedor externo'),
          consultancy: t('Assessoria'),
        };

        let displayValue = rowValue;
        if (isTypeColumn) {
          displayValue = typeTranslationMap[rowValue] || rowValue;
        }

        return (
          <TableCell
            key={col}
            align="left"
            sx={{
              padding: '12px',
              display: 'table-cell',
              ...(columns.indexOf(col) === 1 && {
                minWidth: { xs: '130px', md: 'auto' },
                textAlign: { xs: 'center', md: 'left' },
              }),
            }}
          >
            {isContactColumn ? (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 0.5,
                }}
              >
                {row.contacts && row.contacts.length > 0 ? (
                  <>
                    <Typography variant="caption">
                      {row.contacts[0].name}
                    </Typography>
                    {row.contacts.length > 1 && (
                      <Typography
                        variant="caption"
                        sx={{
                          ml: 0.5,
                          backgroundColor: '#f0f0f0',
                          borderRadius: '8px',
                          padding: '2px 8px',
                        }}
                      >
                        {`+ ${row.contacts.length - 1}`}
                      </Typography>
                    )}
                  </>
                ) : (
                  <Typography variant="caption">-</Typography>
                )}
              </Box>
            ) : (
              <Typography variant="caption">{displayValue}</Typography>
            )}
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
      <Typography variant="h6">{t(title)}</Typography>
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: { xs: 0, sm: 650 } }} aria-label="simple table">
          <TableHead>
            <TableRow>
              {columns.map((col: string) => (
                <TableCell
                  key={col}
                  sx={{
                    color: 'text.secondary',
                    paddingBottom: '6px',
                    paddingLeft: '12px',
                    width: { xs: '100%', md: 'auto' },
                    ...(columns.indexOf(col) === 1 && {
                      minWidth: { xs: '130px', md: 'auto' },
                      textAlign: { xs: 'center', md: 'left' },
                    }),
                  }}
                >
                  {t(col)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row: ICompanyPartner) => (
              <CustomTableRow
                key={`${row.name}-${row.id}`}
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                actions={actions({
                  idPartner: row.id,
                })}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default function CompanyPartners() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const { user } = useAuth();
  const { setIsLoading } = useLoading();
  const [companyPartners, setCompanyPartners] = useState<ICompanyPartner[]>([]);
  const [isOpenDeleteCompanyPartner, setIsOpenDeleteCompanyPartner] =
    useState(false);
  const [selectedCompanyPartnerRef, setSelectedCompanyPartnerRef] = useState<
    number | string | null
  >(null);
  const [openTooltipCompanyPartner, setOpenTooltipCompanyPartner] =
    useState(false);

  const handleOpenDelete = (refCompanyPartner: number | string) => {
    setSelectedCompanyPartnerRef(refCompanyPartner);
    setIsOpenDeleteCompanyPartner(true);
  };

  const handleCloseModalDelete = () => {
    setSelectedCompanyPartnerRef(null);
    setIsOpenDeleteCompanyPartner(false);
  };

  const handleCompanyPartnerDelete = async () => {
    if (!selectedCompanyPartnerRef) return;

    const [_, error] = await handleErrorAsync(
      async () => {
        await api.delete(`/api/company_partners/${selectedCompanyPartnerRef}/`);
      },
      {
        biddenMessage: t(
          'Você não tem autorização para excluir esse parceiro. Este parceiro pode estar vinculado a uma análise.',
        ),
      },
    );

    if (error) {
      Toast('error', error.message);
      handleCloseModalDelete();
      return;
    }

    const updatedPartners = companyPartners.filter(
      (companyPartner) => companyPartner.id !== selectedCompanyPartnerRef,
    );
    const newTotalCount = totalCount - 1;
    const newTotalPages = Math.ceil(newTotalCount / PAGE_SIZE);

    if (updatedPartners.length === 0 && page > 1) {
      setPage(page - 1);
    } else {
      setCompanyPartners(updatedPartners);
    }

    setTotalCount(newTotalCount);
    setTotalPages(newTotalPages);
    handleCloseModalDelete();
    Toast('success', t('Parceiro excluído com sucesso!'));
  };

  const columnsPartner = mdDown
    ? [t('Parceiro'), t('Editar'), t('Deletar')]
    : [t('Parceiro'), t('Tipo'), t('Contatos'), t('Editar'), t('Deletar')];

  const columnMapping = {
    [t('Parceiro')]: 'name',
    [t('Tipo')]: 'partnership_type',
    [t('Contatos')]: 'contacts',
  };

  const actionsMapping = ({
    idPartner,
  }: {
    idPartner: number;
  }): { [key: string]: JSX.Element } => ({
    [t('Editar')]: (
      <IconButton
        key="edit"
        LinkComponent={Link}
        onClick={
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'change_companypartner'))
            ? undefined
            : (e) => {
                e.preventDefault(),
                  Toast(
                    'error',
                    t('Você não tem permissão para editar parceiros'),
                  );
              }
        }
        href={`${ROUTES.settings.partners.edit}?idPartner=${idPartner}`}
        data-testid={`edit-button-${idPartner}`}
      >
        <EditOutlined />
      </IconButton>
    ),
    [t('Deletar')]: (
      <IconButton
        key="delete"
        onClick={() => {
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'delete_companypartner'))
            ? handleOpenDelete(idPartner)
            : Toast(
                'error',
                t('Você não tem permissão para deletar parceiros'),
              );
        }}
        data-testid={`delete-button-${idPartner}`}
      >
        <DeleteForeverTwoTone />
      </IconButton>
    ),
  });

  useLayoutEffect(() => {
    setIsLoading(true, { overlayScreen: true });
    if (user) {
      (async function () {
        const params = new URLSearchParams({
          page: String(page),
          page_size: String(PAGE_SIZE),
        });

        const [partners, partnersError] = await handleErrorAsync(
          async () => {
            return await api.get<IApiPagination<ICompanyPartner[]>>(
              `/api/company_partners/?${params}`,
            );
          },
          {
            biddenMessage: t(
              'Você não tem autorização para visualizar a lista de parceiros',
            ),
          },
        );

        setIsLoading(false);

        if (partnersError) {
          Toast('error', partnersError.message);
          return;
        }

        setTotalPages(Math.ceil(partners.data.count / PAGE_SIZE));
        setTotalCount(partners.data.count);
        setCompanyPartners(partners.data.results.flat());
      })();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, page]);

  if (!user) return;

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          height: '100%',
        }}
      >
        {!mdDown && (
          <Breadcrumbs
            aria-label="breadcrumb"
            sx={{ fontSize: '12px', color: '#000000' }}
          >
            <Link href={ROUTES.settings.index}>{t('Configurações')}</Link>
            <Typography fontSize={12} color="#808080">
              {t('Parceiros')}
            </Typography>
          </Breadcrumbs>
        )}
        <Box
          display="flex"
          flexDirection="row"
          alignItems="center"
          justifyContent={mdDown ? 'center' : 'left'}
          width="100%"
          position="relative"
        >
          {mdDown && (
            <IconButton
              LinkComponent={Link}
              href={ROUTES.settings.index}
              sx={{ position: 'absolute', left: 0 }}
            >
              <KeyboardBackspace />
            </IconButton>
          )}
          <Typography variant="h6">{t('Parceiros')}</Typography>
        </Box>
        {!mdDown && (
          <Tooltip
            title={t('Você não tem autorização para adicionar parceiros')}
            disableHoverListener={
              !(
                !(user && hasFullPermissions(user)) &&
                !(user && hasPermission(user, 'add_companypartner'))
              )
            }
            placement={mdDown ? 'bottom' : 'right'}
            leaveTouchDelay={4000}
            open={openTooltipCompanyPartner}
            onOpen={() => setOpenTooltipCompanyPartner(true)}
            onClose={() => setOpenTooltipCompanyPartner(false)}
            slotProps={
              mdDown
                ? {
                    popper: {
                      modifiers: [
                        {
                          name: 'offset',
                          options: {
                            offset: [60, -50],
                          },
                        },
                      ],
                    },
                  }
                : undefined
            }
          >
            <Box
              sx={{ width: 'fit-content' }}
              onClick={() => {
                if (mdDown) {
                  setOpenTooltipCompanyPartner((prev) => !prev);
                }
              }}
            >
              <Button
                variant="contained"
                LinkComponent={Link}
                fullWidth={mdDown}
                sx={{
                  mb: companyPartners.length === 0 ? '' : '32px',
                  textTransform: 'none',
                  maxWidth: { xs: '100%', md: '184px' },
                }}
                startIcon={<Add />}
                href={ROUTES.settings.partners.new}
                disabled={
                  !(user && hasFullPermissions(user)) &&
                  !(user && hasPermission(user, 'add_companypartner'))
                }
              >
                {t('Adicionar parceiro')}
              </Button>
            </Box>
          </Tooltip>
        )}
        {companyPartners.length === 0 ? (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6">{t('Lista de Parceiros')}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
              {user &&
              (hasFullPermissions(user) ||
                hasPermission(user, 'view_companypartner'))
                ? t('Ainda não existem parceiros adicionados')
                : t(
                    'Você não tem autorização para visualizar a lista de parceiros',
                  )}
            </Typography>
          </Box>
        ) : (
          <>
            <CustomTable
              title={t('Lista de Parceiros')}
              rows={companyPartners}
              columns={columnsPartner}
              columnMapping={columnMapping}
              actions={actionsMapping}
            />
            <Box
              display="flex"
              justifyContent="center"
              sx={{
                marginTop: 'auto',
              }}
            >
              <Pagination
                count={totalPages}
                page={page}
                onChange={(_, value) => setPage(value)}
                color="primary"
              />
            </Box>
          </>
        )}
        {mdDown && (
          <Box sx={{ position: 'fixed', zIndex: 5, bottom: 32, right: 32 }}>
            <Fab
              LinkComponent={Link}
              href={ROUTES.analysis.new}
              size="large"
              color="primary"
              disabled={
                !(user && hasFullPermissions(user)) &&
                !(user && hasPermission(user, 'add_companypartner'))
              }
            >
              <Add />
            </Fab>
          </Box>
        )}
      </Box>
      <ModalDefault
        isOpen={isOpenDeleteCompanyPartner}
        onClose={handleCloseModalDelete}
        src={attention}
        primaryButtonProps={{
          onClick: handleCompanyPartnerDelete,
        }}
        secondaryButtonProps={{ onClick: handleCloseModalDelete }}
        title={t('Você realmente deseja excluir o parceiro?')}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </>
  );
}
