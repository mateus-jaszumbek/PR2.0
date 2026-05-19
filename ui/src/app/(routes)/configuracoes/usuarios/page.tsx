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
import { ICompanyInvite } from '@/types/api/companyInvites';
import { IUser } from '@/types/api/users';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { formatPhoneNumber } from '@/utils/index';
import { cpfMask } from '@/utils/masks';
import { hasPermission, hasFullPermissions } from '@/utils/permissions';
import {
  Add,
  DeleteForeverTwoTone,
  EditOutlined,
  KeyboardBackspace,
  PersonOutlined,
} from '@mui/icons-material';
import {
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  IconButton,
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
  row: IUser | ICompanyInvite;
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: { [key: string]: JSX.Element };
}
interface TableProps {
  title: string;
  rows: IUser[] | ICompanyInvite[];
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: ({ idUser, keyCompany }: { idUser: number; keyCompany: string }) => {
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
        const columnTitle = columnMapping[col] as keyof (IUser &
          ICompanyInvite);
        const isColumnName = columnTitle === 'name';
        const isColumnPhone = columnTitle === 'phone';
        const isColumnCPF = columnTitle === 'cpf';
        const isColumnDate =
          columnTitle === 'date_joined' || columnTitle === 'created_at';
        const rowValue = String(
          (row as any)[columnMapping[col] as keyof (IUser & ICompanyInvite)] ??
            '',
        );
        const formattedValue = isColumnPhone
          ? formatPhoneNumber(rowValue)
          : isColumnCPF
            ? cpfMask(rowValue)
            : isColumnDate
              ? new Date(rowValue).toLocaleDateString()
              : rowValue;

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
            {isColumnName ? (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Avatar
                  src={
                    'avatar' in row
                      ? (row as IUser).avatar || undefined
                      : undefined
                  }
                  sx={{ backgroundColor: '#E9E9E9' }}
                >
                  {(!('avatar' in row) || !(row as IUser).avatar) && (
                    <PersonOutlined
                      sx={{ color: '#D8D8D8', fontSize: '30px' }}
                    />
                  )}
                </Avatar>
                <Box sx={{ marginLeft: 2 }}>
                  <Typography variant="caption">{formattedValue}</Typography>
                  <Typography
                    sx={{ color: 'text.secondary', fontSize: '10px' }}
                  >
                    {'membership' in row && (row as IUser).membership?.is_admin
                      ? t('Administrador')
                      : t('Usuário')}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Typography variant="caption">{formattedValue}</Typography>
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
            {rows.map((row: IUser | ICompanyInvite) => (
              <CustomTableRow
                key={`${row.name}-${row.id}`}
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                actions={actions({
                  idUser: row.id,
                  keyCompany: 'key' in row ? row.key : '',
                })}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default function UsersList() {
  const { t } = useTranslation();
  const theme = useTheme();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const { user } = useAuth();
  const { setIsLoading } = useLoading();
  const [usersData, setUsersData] = useState<IUser[]>([]);
  const [invitesPendingData, setInvitesPendingData] = useState<
    ICompanyInvite[]
  >([]);
  const [isOpenDeleteUser, setIsOpenDeleteUser] = useState(false);
  const [textModalDelete, setTextModalDelete] = useState('');
  const [selectedUserRef, setSelectedUserRef] = useState<
    number | string | null
  >(null);
  const [openTooltipInviteUser, setOpenTooltipInviteUser] = useState(false);

  const handleOpenDelete = (
    context: 'usuário' | 'convite',
    refUser: number | string,
  ) => {
    setTextModalDelete(context);
    setSelectedUserRef(refUser);
    setIsOpenDeleteUser(true);
  };

  const handleCloseModalDelete = () => {
    setTextModalDelete('');
    setSelectedUserRef(null);
    setIsOpenDeleteUser(false);
  };

  const handleUserDelete = async () => {
    if (!selectedUserRef) return;

    if (textModalDelete === 'convite') {
      const [_, error] = await handleErrorAsync(async () => {
        await api.delete(`/api/company_invites/${selectedUserRef}/`);
      });

      if (error) {
        Toast('error', error.message);
        return;
      }

      Toast('success', t('Convite excluído com sucesso!'));
      setInvitesPendingData((prev) =>
        prev.filter((invite) => invite.key !== selectedUserRef),
      );
      handleCloseModalDelete();
    } else {
      const [_, error] = await handleErrorAsync(async () => {
        await api.delete(`/auth/users/${selectedUserRef}/`);
      });

      if (error) {
        Toast('error', error.message);
        return;
      }

      Toast('success', t('Usuário excluído com sucesso!'));
      setUsersData((prev) =>
        prev.filter((user) => user.id !== selectedUserRef),
      );
      handleCloseModalDelete();
    }
  };

  const columnsInvite = mdDown
    ? [t('Nome/Cargo'), t('Deletar convite')]
    : [t('Nome/Cargo'), t('E-mail'), t('Convite'), t('Deletar convite')];

  const columnsUsersList = mdDown
    ? [t('Nome/Cargo'), t('Editar')]
    : [
        t('Nome/Cargo'),
        t('CPF'),
        t('E-mail'),
        t('Telefone'),
        t('Cadastro'),
        t('Editar'),
        t('Deletar'),
      ];

  const columnMapping = {
    [t('Nome/Cargo')]: 'name',
    [t('CPF')]: 'cpf',
    [t('E-mail')]: 'email',
    [t('Telefone')]: 'phone',
    [t('Cadastro')]: 'date_joined',
    [t('Convite')]: 'created_at',
  };

  const actionsMapping = ({
    idUser,
    keyCompany,
  }: {
    idUser: number;
    keyCompany: string;
  }): { [key: string]: JSX.Element } => ({
    [t('Editar')]: (
      <IconButton
        key="edit"
        LinkComponent={Link}
        onClick={
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'change_user'))
            ? undefined
            : (e) => {
                e.preventDefault(),
                  Toast(
                    'error',
                    t('Você não tem permissão para editar usuários'),
                  );
              }
        }
        href={`${ROUTES.settings.users.edit}?idUser=${idUser}`}
        data-testid={`edit-button-${idUser}`}
      >
        <EditOutlined />
      </IconButton>
    ),
    [t('Deletar convite')]: (
      <IconButton
        key="delete-invite"
        onClick={() => {
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'delete_companyinvite'))
            ? handleOpenDelete('convite', keyCompany)
            : Toast(
                'error',
                t('Você não tem permissão para deletar convite de usuários'),
              );
        }}
        data-testid={`delete-invite-button-${keyCompany}`}
      >
        <DeleteForeverTwoTone />
      </IconButton>
    ),
    [t('Deletar')]: (
      <IconButton
        key="delete"
        onClick={() => {
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'delete_user'))
            ? handleOpenDelete('usuário', idUser)
            : Toast('error', t('Você não tem permissão para deletar usuários'));
        }}
        data-testid={`delete-button-${idUser}`}
      >
        <DeleteForeverTwoTone />
      </IconButton>
    ),
  });

  useLayoutEffect(() => {
    setIsLoading(true, { overlayScreen: true });
    if (user) {
      (async function () {
        const [usersDataResponse, usersError] = await handleErrorAsync(
          async () => {
            return await api.get<IUser[]>('/auth/users/');
          },
          {
            biddenMessage: t(
              'Você não tem autorização para visualizar a lista de usuários',
            ),
          },
        );

        const [invitesDataResponse, invitesError] = await handleErrorAsync(
          async () => {
            return await api.get<ICompanyInvite[]>('/api/company_invites/');
          },
          {
            biddenMessage: t(
              'Você não tem autorização para visualizar a lista de convites',
            ),
          },
        );

        setIsLoading(false);

        const removeLoggedInUser = usersDataResponse?.data.filter(
          (newListUsers) => {
            return newListUsers.id !== user.id;
          },
        );

        if (usersError && invitesError) {
          Toast(
            'error',
            t(
              'Você não tem autorização para ver a lista de usuários e convites',
            ),
          );
          return;
        }

        if (usersError && !invitesError) {
          setInvitesPendingData(invitesDataResponse.data);
          Toast('error', usersError.message);
          return;
        }

        if (invitesError && !usersError) {
          removeLoggedInUser && setUsersData(removeLoggedInUser);
          Toast('error', invitesError.message);
          return;
        }

        if (!invitesError && !usersError) {
          removeLoggedInUser && setUsersData(removeLoggedInUser);
          setInvitesPendingData(invitesDataResponse.data);
        }
      })();
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
              {t('Usuários')}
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
          <Typography variant="h6">{t('Usuários')}</Typography>
        </Box>
        <Tooltip
          title={t('Você não tem autorização para convidar usuários')}
          disableHoverListener={
            !(
              !hasFullPermissions(user) &&
              !hasPermission(user, 'add_companyinvite')
            )
          }
          placement={mdDown ? 'bottom' : 'right'}
          leaveTouchDelay={4000}
          open={openTooltipInviteUser}
          onOpen={() => setOpenTooltipInviteUser(true)}
          onClose={() => setOpenTooltipInviteUser(false)}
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
                setOpenTooltipInviteUser((prev) => !prev);
              }
            }}
          >
            <Button
              variant="contained"
              LinkComponent={Link}
              fullWidth={mdDown}
              sx={{
                mb: invitesPendingData.length === 0 ? '' : '32px',
                textTransform: 'none',
                maxWidth: { xs: '100%', md: '184px' },
              }}
              startIcon={<Add />}
              href={ROUTES.settings.users.invite}
              disabled={
                !hasFullPermissions(user) &&
                !hasPermission(user, 'add_companyinvite')
              }
            >
              {t('Convidar usuário')}
            </Button>
          </Box>
        </Tooltip>
        {invitesPendingData.length === 0 ? (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6">{t('Convites')}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
              {hasFullPermissions(user) ||
              hasPermission(user, 'view_companyinvite')
                ? t('Ainda não existem convites pendentes')
                : t(
                    'Você não tem autorização para visualizar a lista de convites',
                  )}
            </Typography>
          </Box>
        ) : (
          <CustomTable
            title={t('Convites')}
            rows={invitesPendingData}
            columns={columnsInvite}
            columnMapping={columnMapping}
            actions={actionsMapping}
          />
        )}
        {usersData.length === 0 ? (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6">{t('Lista de Usuários')}</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
              {hasFullPermissions(user) || hasPermission(user, 'view_user')
                ? t('Ainda não existem usuários cadastrados')
                : t(
                    'Você não tem autorização para visualizar a lista de usuários',
                  )}
            </Typography>
          </Box>
        ) : (
          <CustomTable
            title={t('Lista de Usuários')}
            rows={usersData}
            columns={columnsUsersList}
            columnMapping={columnMapping}
            actions={actionsMapping}
          />
        )}
      </Box>
      <ModalDefault
        isOpen={isOpenDeleteUser}
        onClose={handleCloseModalDelete}
        src={attention}
        primaryButtonProps={{
          onClick: handleUserDelete,
        }}
        secondaryButtonProps={{
          onClick: handleCloseModalDelete,
        }}
        title={
          textModalDelete === 'convite'
            ? t('Você realmente deseja excluir o convite a este usuário?')
            : t('Você realmente deseja excluir o usuário?')
        }
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </>
  );
}
