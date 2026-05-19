'use client';

import { useTranslation } from 'react-i18next';

import { useDrawerContext } from '@/contexts/DrawerContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { handleErrorAsync } from '@/utils/handlers';
import { Box, Button } from '@mui/material';

interface IFormButtonsProps {
  registrationInviteKey?: string;
}

const FormButtons = ({ registrationInviteKey }: IFormButtonsProps) => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { isDrawerOpen } = useDrawerContext();

  const handleSendLink = async () => {
    setIsLoading(true);
    const [, error] = await handleErrorAsync(async () => {
      await api.post(
        `/api/registration_invites/${registrationInviteKey}/notify_by_email/`,
      );
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Link enviado com sucesso!'));
  };

  return (
    <Box
      sx={(theme) => ({
        zIndex: 2,
        width: 'min(396px, 45%)',
        height: 'fit-content',
        backgroundColor: 'background.paper',
        display: 'flex',
        gap: 2,
        right: 0,
        [theme.breakpoints.up('md')]: { position: 'absolute', top: 0 },
        [theme.breakpoints.down(1130)]: {
          ...(!isDrawerOpen && {
            width: 'calc(100% - 385px)',
            flexDirection: 'column',
            gap: 1,
          }),
        },
        [theme.breakpoints.down('md')]: {
          boxShadow: '0px -2px 4px rgba(0, 0, 0, 0.1)',
          width: '100%',
          flexDirection: 'row',
          position: 'fixed',
          bottom: 0,
          p: 2,
        },
        [theme.breakpoints.down('sm')]: { flexDirection: 'column' },
      })}
    >
      <Button
        variant="outlined"
        onClick={handleSendLink}
        sx={{ textTransform: 'none' }}
        fullWidth
      >
        {t('Enviar link')}
      </Button>

      <Button
        type="submit"
        variant="contained"
        sx={{ textTransform: 'none' }}
        fullWidth
      >
        {t('Salvar alterações')}
      </Button>
    </Box>
  );
};

export default FormButtons;
