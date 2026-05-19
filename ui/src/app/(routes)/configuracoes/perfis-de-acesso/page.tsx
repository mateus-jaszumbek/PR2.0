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
import { theme } from '@/theme';
import { ICompanyInvite } from '@/types/api/companyInvites';
import { IGroups } from '@/types/api/groups';
import { IUser } from '@/types/api/users';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import {
  Add,
  DeleteForeverTwoTone,
  EditOutlined,
  KeyboardBackspace,
  MoreVert,
} from '@mui/icons-material';
import {
  Box,
  Breadcrumbs,
  Button,
  IconButton,
  Typography,
  useMediaQuery,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Fab,
  Menu,
  MenuItem,
  Divider,
  Tooltip,
} from '@mui/material';

interface TableRowProps {
  row: IGroups;
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: { [key: string]: JSX.Element };
}
interface TableProps {
  rows: IGroups[];
  columns: string[];
  columnMapping: { [key: string]: string };
  actions: ({ idAccessProfile }: { idAccessProfile: number }) => {
    [key: string]: JSX.Element;
  };
  handleOpenDelete: (id: number) => void;
}

const CustomTableRow = ({
  row,
  columns,
  columnMapping,
  actions,
  handleOpenDelete,
}: TableRowProps & { handleOpenDelete: (id: number) => void }) => {
  const { t } = useTranslation();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [isOpenEditMenu, setIsOpenEditMenu] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleChangeEditMenu = (event: React.MouseEvent<HTMLElement>) => {
    setIsOpenEditMenu(!isOpenEditMenu);
    setAnchorEl(event.currentTarget);
  };

  return (
    <TableRow sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
      {columns.map((col) => {
        const columnTitle = columnMapping[col] as keyof IGroups;
        const isColumnDate = columnTitle === 'created_at';
        const isColumnUsersCount = columnTitle === 'users_count';
        const rowValue = String(
          (row as any)[columnMapping[col] as keyof (IUser & ICompanyInvite)] ??
            '',
        );
        const formattedValue = isColumnDate
          ? new Date(rowValue).toLocaleDateString()
          : isColumnUsersCount
            ? `${rowValue} ${t('usuários')}`
            : rowValue;

        return (
          <TableCell
            key={col}
            align="left"
            sx={{ padding: '12px', display: 'table-cell' }}
          >
            <Typography variant="caption">{formattedValue}</Typography>
            {actions[col]}
          </TableCell>
        );
      })}
      {mdDown && (
        <TableCell
          align="left"
          sx={{ padding: '12px', display: 'table-cell', width: 0 }}
        >
          <IconButton onClick={handleChangeEditMenu}>
            <MoreVert />
          </IconButton>
          <Menu
            open={isOpenEditMenu}
            onClose={handleChangeEditMenu}
            anchorEl={anchorEl}
            slotProps={{
              paper: {
                style: {
                  height: 'fit-content',
                  width: '200px',
                  boxShadow: '0px 1px 6px 1px rgba(0, 0, 0, 0.25)',
                  borderRadius: '8px',
                },
              },
            }}
            sx={{
              '.MuiMenuItem-root': {
                justifyContent: 'center',
                p: 0,
              },
              '.MuiMenu-list': {
                padding: 0,
              },
            }}
          >
            <MenuItem
              component={Link}
              href={`${ROUTES.settings.access_profiles.edit}/?idAccessProfile=${row.id}`}
              sx={{ gap: 1 }}
            >
              <EditOutlined fontSize="small" sx={{ color: '#808080' }} />
              <Typography variant="body2">{t('Editar')}</Typography>
            </MenuItem>
            <Divider sx={{ m: '0px !important' }} />
            <MenuItem onClick={() => handleOpenDelete(row.id)} sx={{ gap: 1 }}>
              <DeleteForeverTwoTone
                fontSize="small"
                sx={{ color: '#808080' }}
              />
              <Typography variant="body2">{t('Deletar')}</Typography>
            </MenuItem>
          </Menu>
        </TableCell>
      )}
    </TableRow>
  );
};

const CustomTable = ({
  rows,
  columns,
  columnMapping,
  actions,
  handleOpenDelete,
}: TableProps & { handleOpenDelete: (id: number) => void }) => {
  const { t } = useTranslation();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Box>
      <TableContainer component={Paper}>
        <Table sx={{ minWidth: { xs: 0, sm: 650 } }}>
          <TableHead>
            <TableRow>
              {columns.map((col: string) => (
                <TableCell
                  align="left"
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
              {mdDown && <TableCell />}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row: IGroups) => (
              <CustomTableRow
                key={`${row.name}-${row.id}`}
                row={row}
                columns={columns}
                columnMapping={columnMapping}
                actions={actions({
                  idAccessProfile: row.id,
                })}
                handleOpenDelete={handleOpenDelete}
              />
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default function AccessProfile() {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { user } = useAuth();

  const mdDown = useMediaQuery(theme.breakpoints.down('md'));

  const [accessProfiles, setAccessProfiles] = useState<IGroups[]>([]);
  const [isOpenDeleteAccessProfile, setIsOpenDeleteAccessProfile] =
    useState(false);
  const [selectedDeleteAccessProfileRef, setSelectedDeleteAccessProfileRef] =
    useState<number | string | null>(null);

  const [openTooltipAddAccessProfile, setOpenTooltipAddAccessProfile] =
    useState(false);

  const columnsInvite = mdDown
    ? [t('Nome'), t('Ativos')]
    : [t('Nome'), t('Criação'), t('Ativos'), t('Editar'), t('Deletar')];

  const columnMapping = {
    [t('Nome')]: 'name',
    [t('Criação')]: 'created_at',
    [t('Ativos')]: 'users_count',
  };

  const handleCloseModalDeleteAccessProfile = () => {
    setIsOpenDeleteAccessProfile(false);
  };

  const handleDeleteAccessProfile = async () => {
    if (!selectedDeleteAccessProfileRef) return;

    const [_, error] = await handleErrorAsync(async () => {
      await api.delete(`/auth/groups/${selectedDeleteAccessProfileRef}/`);
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Grupo excluído com sucesso!'));
    setAccessProfiles((prev) =>
      prev.filter((invite) => invite.id !== selectedDeleteAccessProfileRef),
    );
    handleCloseModalDeleteAccessProfile();
  };

  const handleOpenDelete = (idAccessProfile: number) => {
    setSelectedDeleteAccessProfileRef(idAccessProfile);
    setIsOpenDeleteAccessProfile(true);
  };

  const actionsMapping = ({
    idAccessProfile,
  }: {
    idAccessProfile: number;
  }): { [key: string]: JSX.Element } => ({
    [t('Editar')]: (
      <IconButton
        key="edit"
        LinkComponent={Link}
        onClick={
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'change_group'))
            ? undefined
            : (e) => {
                e.preventDefault(),
                  Toast(
                    'error',
                    t(
                      'Você não tem autorização para editar o perfil de acesso',
                    ),
                  );
              }
        }
        href={`${ROUTES.settings.access_profiles.edit}/?idAccessProfile=${idAccessProfile}`}
      >
        <EditOutlined />
      </IconButton>
    ),
    [t('Deletar')]: (
      <IconButton
        key="delete-invite"
        onClick={() => {
          (user && hasFullPermissions(user)) ||
          (user && hasPermission(user, 'delete_group'))
            ? handleOpenDelete(idAccessProfile)
            : Toast(
                'error',
                t('Você não tem autorização para deletar o perfil de acesso'),
              );
        }}
      >
        <DeleteForeverTwoTone />
      </IconButton>
    ),
  });

  const handleGetAccessProfiles = async () => {
    setIsLoading(true, { overlayScreen: true });

    const [groups, groupsError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IGroups[]>(`/auth/groups/`);
      return data;
    }).finally(() => setIsLoading(false));

    if (groupsError) {
      Toast('error', groupsError.message);
      return;
    }
    setAccessProfiles(groups);
  };

  useLayoutEffect(() => {
    handleGetAccessProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
              {t('Perfis de acesso')}
            </Typography>
          </Breadcrumbs>
        )}
        <Box
          sx={{
            position: 'relative',
          }}
        >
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
            <Typography variant="h6">
              {t('Lista de perfis de acesso')}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              mt: 1,
            }}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                position: { xs: 'static', md: 'absolute' },
                gap: 2,
                right: 0,
                top: 0,
              }}
            >
              {!mdDown && (
                <Tooltip
                  title={t(
                    'Você não tem autorização para adicionar um perfil de acesso',
                  )}
                  disableHoverListener={
                    !(
                      !hasFullPermissions(user) &&
                      !hasPermission(user, 'add_group')
                    )
                  }
                  placement="left"
                >
                  <Box sx={{ width: 'fit-content' }}>
                    <Button
                      LinkComponent={Link}
                      href={ROUTES.settings.access_profiles.new}
                      variant="outlined"
                      disabled={
                        !hasFullPermissions(user) &&
                        !hasPermission(user, 'add_group')
                      }
                      sx={{
                        textTransform: 'none',
                        maxWidth: { xs: '100%', md: '184px' },
                      }}
                      startIcon={<Add />}
                    >
                      {t('Adicionar perfil')}
                    </Button>
                  </Box>
                </Tooltip>
              )}
            </Box>
            {accessProfiles.length === 0 ? (
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: { xs: 'center', md: 'start' },
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ color: 'text.secondary', mt: 1 }}
                >
                  {t('Ainda não há perfis de acesso cadastrados')}
                </Typography>
              </Box>
            ) : (
              <CustomTable
                rows={accessProfiles}
                columns={columnsInvite}
                columnMapping={columnMapping}
                actions={actionsMapping}
                handleOpenDelete={handleOpenDelete}
              />
            )}
          </Box>
        </Box>
      </Box>
      {mdDown && (
        <Tooltip
          title={t(
            'Você não tem autorização para adicionar um perfil de acesso',
          )}
          disableHoverListener={
            !(!hasFullPermissions(user) && !hasPermission(user, 'add_group'))
          }
          placement="left"
          leaveTouchDelay={4000}
          open={openTooltipAddAccessProfile}
          onOpen={() => setOpenTooltipAddAccessProfile(true)}
          onClose={() => setOpenTooltipAddAccessProfile(false)}
        >
          <Box
            sx={{
              position: 'fixed',
              bottom: 30,
              right: 30,
              width: 'fit-content',
            }}
            onClick={() => {
              setOpenTooltipAddAccessProfile((prev) => !prev);
            }}
          >
            <Fab
              LinkComponent={Link}
              href={ROUTES.settings.access_profiles.new}
              size="large"
              color="primary"
              aria-label="add-new-token"
              disabled={
                !hasFullPermissions(user) && !hasPermission(user, 'add_group')
              }
            >
              <Add />
            </Fab>
          </Box>
        </Tooltip>
      )}
      <ModalDefault
        isOpen={isOpenDeleteAccessProfile}
        onClose={handleCloseModalDeleteAccessProfile}
        src={attention}
        primaryButtonProps={{
          onClick: handleDeleteAccessProfile,
        }}
        secondaryButtonProps={{ onClick: handleCloseModalDeleteAccessProfile }}
        title={t('Você realmente deseja excluir o perfil de acesso?')}
        primaryTextButton={t('Sim, quero excluir')}
        secondaryTextButton={t('Cancelar')}
      />
    </>
  );
}
