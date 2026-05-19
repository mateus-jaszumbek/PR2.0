'use client';

import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { IModuleResponsibleUser } from '@/types/api/module';
import { formatPhoneNumber } from '@/utils';
import { DeleteOutline } from '@mui/icons-material';
import { Box, IconButton, Paper, Typography } from '@mui/material';

interface IResponsibleUserBaseCard {
  responsibleUser: IModuleResponsibleUser | null;
  children: ReactNode;
  hiddenInfo?: boolean;
  count: number;
  onDelete?: () => void;
}

const ResponsibleUserBaseCard = (props: IResponsibleUserBaseCard) => {
  const {
    children,
    count,
    responsibleUser,
    hiddenInfo = false,
    onDelete,
  } = props;

  const { t } = useTranslation();

  return (
    <Paper
      elevation={0}
      sx={[
        {
          py: 1,
          borderBottom: '1px solid #00000099',
          borderRadius: 0,
          position: 'relative',
          height: '100%',
        },
        responsibleUser && {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 0.5,
        },
      ]}
    >
      {onDelete && (
        <IconButton
          size="small"
          onClick={onDelete}
          sx={{ position: 'absolute', top: 3, right: 2 }}
        >
          <DeleteOutline />
        </IconButton>
      )}

      <Typography variant="caption" color="text.secondary">
        {t('{{count}}º Responsável', { count, ordinal: true })}
      </Typography>

      <Box display="flex" alignItems="center" justifyContent="space-between">
        {children}
      </Box>

      {!hiddenInfo && responsibleUser && (
        <>
          {responsibleUser.phone && (
            <Typography variant="body2" color="text.secondary">
              {formatPhoneNumber(responsibleUser.phone)}
            </Typography>
          )}

          <Typography variant="body2" color="text.secondary">
            {responsibleUser.email}
          </Typography>
        </>
      )}
    </Paper>
  );
};

export default ResponsibleUserBaseCard;
