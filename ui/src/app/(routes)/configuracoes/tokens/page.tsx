'use client';

import { MouseEvent, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CompanyInfoModal from '@/components/Configurations/Tokens/CompanyInfoModal';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IRegistrationInvite } from '@/types/api/registrationInvites';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { formatPhoneNumber } from '@/utils/index';
import { cnpjMask, cpfMask } from '@/utils/masks';
import { hasFullPermissions } from '@/utils/permissions';
import {
  Add,
  CalendarMonthOutlined,
  DocumentScannerOutlined,
  KeyboardArrowDown,
  PersonOutline,
  RocketLaunchOutlined,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Divider,
  Fab,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

interface IRegistrationInviteListItem
  extends Omit<IRegistrationInvite, 'company'> {
  company: {
    id: number;
    display_name: string | null;
    full_name: string;
    cnpj: string | null;
    cpf: string | null;
    email: string | null;
    phone: string | null;
    logo: string | null;
  } | null;
}

interface TableRowProps {
  row: IRegistrationInviteListItem;
  columns: string[];
  columnMapping: { [key: string]: string };
  onOpenCompanyInfo?: (companyId: number | null) => void;
}
interface TableProps {
  title: 'Pendentes' | 'Tokens cadastrados';
  rows: IRegistrationInviteListItem[];
  columns: string[];
  columnMapping: { [key: string]: string };
  onOpenCompanyInfo?: (companyId: number | null) => void;
}

const CustomTableRow = ({
  row,
  columns,
  columnMapping,
  onOpenCompanyInfo,
}: TableRowProps) => {
  const { user } = useAuth();
  const { t } = useTranslation();

  const getCnpjCpf = (row: IRegistrationInviteListItem) => {
    return row.company?.cnpj
      ? cnpjMask(row.company?.cnpj)
      : cpfMask(row.company?.cpf ?? '');
  };

  const handleClickLink = (event: MouseEvent<HTMLAnchorElement>) => {
    if (row.company) {
      event.preventDefault();
      onOpenCompanyInfo?.(row.company.id);
    }
  };

  return (
    <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
      {columns.map((col) => {
        const cpfOrCnpj = getCnpjCpf(row);

        const columnTitle = columnMapping[col] as
          | keyof IRegistrationInvite
          | 'cnpj_cpf'
          | 'plan_name';

        const isColumnCompany = columnTitle === 'company';

        const isColumnPhone = columnTitle === 'phone';

        const isColumnCPFOrCNPJ = columnTitle === 'cnpj_cpf';

        const isColumnPlan = columnTitle === 'plan_name';

        const isColumnDate =
          columnTitle === 'valid_until' ||
          columnTitle === 'date_joined' ||
          columnTitle === 'expires_at' ||
          columnTitle === 'created_at' ||
          columnTitle === 'updated_at';

        const iColumnLinkValidate = columnTitle === 'expires_at';

        const rowValue = String(
          row[columnMapping[col] as keyof IRegistrationInvite] ?? '',
        );

        const formattedValue = isColumnPhone
          ? formatPhoneNumber(rowValue)
          : isColumnCPFOrCNPJ
            ? cpfOrCnpj
            : isColumnDate
              ? rowValue
                ? formatShortDate(rowValue, user?.language_preference)
                : '-'
              : rowValue;

        const ellipsisStyle = {
          display: 'block',
          width: '100%',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          pr: 4,
        };

        const isColumnEmailOrName =
          columnTitle === 'email' || columnTitle === 'name';

        return (
          <TableCell
            key={col}
            align="left"
            sx={[
              { padding: '12px', display: 'table-cell' },
              isColumnEmailOrName && { maxWidth: '200px' },
              (isColumnCompany ||
                (isColumnDate && columnTitle !== 'expires_at')) && {
                width: 'fit-content',
              },
            ]}
          >
            {isColumnCompany ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  color: '#00A8F3',
                  textDecoration: 'underline',
                }}
              >
                <Link
                  onClick={handleClickLink}
                  href={
                    row.company
                      ? '#'
                      : `/configuracoes/tokens/editar?chave=${row.key}`
                  }
                >
                  {row.company ? row.company.id : t('Pendente')}
                </Link>
              </Box>
            ) : (
              <Typography
                variant="caption"
                sx={[
                  isColumnEmailOrName && { ...ellipsisStyle },
                  iColumnLinkValidate && {
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                    paddingY: '5px',
                    paddingX: '10px',
                    borderRadius: '50px',
                  },
                ]}
              >
                {iColumnLinkValidate
                  ? `${t('Expira em')} ${formattedValue}`
                  : isColumnPlan
                    ? row.plan.name
                    : formattedValue}
              </Typography>
            )}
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
  onOpenCompanyInfo,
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
                  }}
                >
                  {t(col)}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <CustomTableRow
                key={row.id}
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                onOpenCompanyInfo={onOpenCompanyInfo}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default function Tokens() {
  const { t } = useTranslation();
  const theme = useTheme();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const router = useRouter();
  const { setIsLoading } = useLoading();
  const { user } = useAuth();
  const [invitesData, setInvitesData] = useState<IRegistrationInviteListItem[]>(
    [],
  );
  const [invitesPendingData, setInvitesPendingData] = useState<
    IRegistrationInviteListItem[]
  >([]);
  const [isOpenSeeMore, setIsOpenSeeMore] = useState<number | null>(null);
  const [companyDetailsId, setCompanyDetailsId] = useState<number | null>(null);

  const handleOpenCompanyInfo = (companyId: number | null) => {
    if (!companyId) return;
    setCompanyDetailsId(companyId);
  };
  const openCompanyInfoModal = !!companyDetailsId;

  const isAccessPage = user ? hasFullPermissions(user) : false;

  const headerBreadcrumbs = [
    { label: t('Configurações'), href: '/configuracoes' },
    { label: t('Tokens de cadastro') },
  ];

  const columnsPendentToken = [
    t('Empresa'),
    t('Envio convite'),
    t('Plano'),
    t('Validade plano'),
    t('Cliente'),
    t('E-mail'),
    t('Validade link'),
  ];

  const columnsUsersList = [
    t('Empresa'),
    t('Envio convite'),
    t('Criação empresa'),
    t('Plano'),
    t('Validade plano'),
    t('Cliente'),
    t('CNPJ/CPF'),
    t('E-mail'),
    t('Último acesso'),
  ];

  const columnMapping = {
    [t('Empresa')]: 'company',
    [t('Envio convite')]: 'created_at',
    [t('Criação empresa')]: 'date_joined',
    [t('Plano')]: 'plan_name',
    [t('Validade plano')]: 'valid_until',
    [t('Cliente')]: 'name',
    [t('CNPJ/CPF')]: 'cnpj_cpf',
    [t('E-mail')]: 'email',
    [t('Último acesso')]: 'updated_at',
    [t('Validade link')]: 'expires_at',
  };

  useLayoutEffect(() => {
    setIsLoading(true, { overlayScreen: true });
    if (!isAccessPage) {
      setIsLoading(false);
      Toast('error', t('Você não tem permissão para acessar essa página.'));
      return router.push(ROUTES.settings.index);
    }

    (async function () {
      const [invites, invitesError] = await handleErrorAsync(async () => {
        const { data } = await api.get<IRegistrationInviteListItem[]>(
          '/api/registration_invites/',
        );
        return data;
      }).finally(() => setIsLoading(false));

      if (invitesError) {
        Toast('error', invitesError.message);
        router.push(ROUTES.settings.index);
        return;
      }

      const filterPendingsInvites = invites.filter((newListUsers) => {
        return !newListUsers.company;
      });

      const filterInvites = invites.filter((newListUsers) => {
        return newListUsers.company;
      });

      setInvitesPendingData(filterPendingsInvites);
      setInvitesData(filterInvites);
      setIsLoading(false);
    })();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isAccessPage) {
    return;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        gap: 3,
      }}
    >
      <Box display={mdDown ? 'block' : 'flex'} justifyContent="space-between">
        <BreadCrumbsHeader
          title={mdDown ? t('Tokens de cadastro') : ''}
          breadcrumbsLinks={headerBreadcrumbs}
        />
        {!mdDown && (
          <Box display="flex">
            <Button
              LinkComponent={Link}
              href={ROUTES.settings.tokens.new_token}
              variant="contained"
              sx={{
                textTransform: 'none',
              }}
              startIcon={<Add />}
            >
              {t('Cadastrar novo')}
            </Button>
          </Box>
        )}
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: mdDown ? 3 : 4,
        }}
      >
        {mdDown ? (
          <>
            <Box display="flex" flexDirection="column" gap={2}>
              <Typography variant="h6">{t('Pendentes')}</Typography>
              {invitesPendingData.length === 0 ? (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('Ainda não existem convites pendentes')}
                </Typography>
              ) : (
                invitesPendingData.map((pendingInvite, index) => (
                  <Box
                    key={index}
                    component={Link}
                    border="1px solid #E0E0E0"
                    borderRadius="12px"
                    padding="14px"
                    display="flex"
                    flexDirection="column"
                    gap={1}
                    href={`${ROUTES.settings.tokens.edit}?chave=${pendingInvite.key}`}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mb: 1,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          bgcolor: 'infoLight.light',
                          color: 'infoLight.main',
                          paddingY: '2px',
                          paddingX: '16px',
                          borderRadius: '50px',
                        }}
                      >
                        {t('Pendente')}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          bgcolor: 'primary.light',
                          color: 'primary.main',
                          paddingY: '2px',
                          paddingX: '16px',
                          borderRadius: '50px',
                        }}
                      >
                        {`${t('Expira em')} ${new Date(
                          pendingInvite.expires_at,
                        ).toLocaleDateString()}`}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <CalendarMonthOutlined sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">
                          {t('Envio convite')}
                        </Typography>
                      </Box>
                      <Typography variant="body2">
                        {new Date(
                          pendingInvite.created_at,
                        ).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <RocketLaunchOutlined sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">{t('Plano')}</Typography>
                      </Box>
                      <Typography variant="body2">
                        {pendingInvite.plan.name}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <PersonOutline sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">
                          {t('Cliente')}
                        </Typography>
                      </Box>
                      <Typography variant="body2">
                        {pendingInvite.name}
                      </Typography>
                    </Box>
                  </Box>
                ))
              )}
            </Box>
            <Box display="flex" flexDirection="column" gap={2}>
              <Typography variant="h6">{t('Tokens cadastrados')}</Typography>
              {invitesData.length === 0 ? (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('Ainda não existem tokens cadastrados')}
                </Typography>
              ) : (
                invitesData.map((invite, index) => (
                  <Box
                    key={index}
                    border="1px solid #E0E0E0"
                    borderRadius="12px"
                    padding="14px"
                    display="flex"
                    flexDirection="column"
                    gap={1}
                    onClick={() => handleOpenCompanyInfo(invite.company!.id)}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        mb: 1,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          bgcolor: 'infoLight.light',
                          color: 'infoLight.main',
                          paddingY: '2px',
                          paddingX: '16px',
                          borderRadius: '50px',
                        }}
                      >
                        {invite.company!.id}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          bgcolor: 'successLight.light',
                          color: 'successLight.main',
                          paddingY: '2px',
                          paddingX: '16px',
                          borderRadius: '50px',
                        }}
                      >
                        {t('Plano proposta')}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <CalendarMonthOutlined sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">
                          {t('Criação empresa')}
                        </Typography>
                      </Box>
                      <Typography variant="body2">10/10/2024</Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <PersonOutline sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">
                          {t('Cliente')}
                        </Typography>
                      </Box>
                      <Typography variant="body2">{invite.name}</Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px',
                          color: '#7f7f7f',
                        }}
                      >
                        <DocumentScannerOutlined sx={{ fontSize: '18px' }} />
                        <Typography variant="caption">
                          {t('CNPJ/CPF')}
                        </Typography>
                      </Box>
                      <Typography variant="body2">
                        {invite.cnpj
                          ? cnpjMask(invite.cnpj)
                          : cpfMask(invite.cpf ?? '')}
                      </Typography>
                    </Box>
                    {isOpenSeeMore === index && (
                      <>
                        <Divider
                          sx={{
                            width: '122px',
                            margin: '0 auto',
                            marginY: '12px',
                          }}
                        />
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              color: '#7f7f7f',
                            }}
                          >
                            <Typography variant="caption">
                              {t('Envio convite')}
                            </Typography>
                          </Box>
                          <Typography variant="body2">
                            {new Date(invite.created_at).toLocaleDateString()}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              color: '#7f7f7f',
                            }}
                          >
                            <Typography variant="caption">
                              {t('Validade plano')}
                            </Typography>
                          </Box>
                          <Typography variant="body2">
                            {invite.valid_until
                              ? new Date(
                                  invite.valid_until,
                                ).toLocaleDateString()
                              : '-'}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              color: '#7f7f7f',
                            }}
                          >
                            <Typography variant="caption">
                              {t('E-mail')}
                            </Typography>
                          </Box>
                          <Typography variant="body2">
                            {invite.email}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            display: 'flex',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              color: '#7f7f7f',
                            }}
                          >
                            <Typography variant="caption">
                              {t('Último acesso')}
                            </Typography>
                          </Box>
                          <Typography variant="body2">
                            {new Date(invite.updated_at).toLocaleString(
                              'pt-BR',
                              {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              },
                            )}
                          </Typography>
                        </Box>
                      </>
                    )}
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <Button
                        sx={{ textTransform: 'none' }}
                        startIcon={
                          <KeyboardArrowDown
                            sx={
                              isOpenSeeMore === index
                                ? { transform: 'scaleY(-1)' }
                                : { transform: 'scaleY(1)' }
                            }
                          />
                        }
                        onClick={(event) => {
                          event.stopPropagation();
                          setIsOpenSeeMore(
                            isOpenSeeMore === index ? null : index,
                          );
                        }}
                      >
                        {`${t('Ver')} ${t(
                          isOpenSeeMore === index ? t('menos') : t('mais'),
                        )}`}
                      </Button>
                    </Box>
                  </Box>
                ))
              )}
            </Box>
            <Fab
              LinkComponent={Link}
              href={ROUTES.settings.tokens.new_token}
              size="large"
              color="primary"
              aria-label="add-new-token"
              sx={{ position: 'fixed', bottom: 30, right: 30 }}
            >
              <Add />
            </Fab>
          </>
        ) : (
          <Box display="flex" flexDirection="column" gap={3}>
            {invitesPendingData.length === 0 ? (
              <Box>
                <Typography variant="h6">{t('Pendentes')}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('Ainda não existem convites pendentes')}
                </Typography>
              </Box>
            ) : (
              <CustomTable
                title={t('Pendentes') as 'Pendentes'}
                rows={invitesPendingData}
                columns={columnsPendentToken}
                columnMapping={columnMapping}
              />
            )}
            {invitesData.length === 0 ? (
              <Box>
                <Typography variant="h6">{t('Tokens cadastrados')}</Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('Ainda não existem tokens cadastrados')}
                </Typography>
              </Box>
            ) : (
              <CustomTable
                title={t('Tokens cadastrados') as 'Tokens cadastrados'}
                rows={invitesData}
                columns={columnsUsersList}
                columnMapping={columnMapping}
                onOpenCompanyInfo={handleOpenCompanyInfo}
              />
            )}
          </Box>
        )}
      </Box>

      {openCompanyInfoModal && (
        <CompanyInfoModal
          companyId={companyDetailsId}
          open={openCompanyInfoModal}
          onClose={() => setCompanyDetailsId(null)}
        />
      )}
    </Box>
  );
}

function formatShortDate(date: string, locale: string = 'pt-BR') {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC' }).format(
    new Date(date),
  );
}
