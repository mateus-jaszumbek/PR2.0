import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import ExpirationCalendarModal from '@/components/Configurations/Tokens/RegistrationInviteForm/ExpirationCalendarModal';
import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { Add, ContentCopy, EditOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  FormControl,
  FormHelperText,
  Link,
  Typography,
} from '@mui/material';

interface FrontendUrlProps {
  frontendUrl?: string;
}

const RegisterTokenAccessLink: React.FC<FrontendUrlProps> = ({
  frontendUrl,
}) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { getValues, formState, clearErrors } = useFormContext();
  const [openCalendar, setOpenCalendar] = useState(false);

  const handleOpenCalendar = () => {
    clearErrors('expires_at');
    setOpenCalendar(true);
  };
  const handleCloseCalendar = () => setOpenCalendar(false);

  const formatData = (date: string) => {
    return new Date(date).toLocaleDateString(user?.language_preference);
  };

  const copyLink = async () => {
    if (frontendUrl) {
      try {
        await navigator.clipboard.writeText(frontendUrl);
        Toast('success', t('Link copiado com sucesso!'));
      } catch {
        Toast('error', t('Erro ao copiar o link!'));
      }
    }
  };

  return (
    <Box
      sx={{ width: '100%' }}
      display="flex"
      flexDirection="column"
      py={2}
      gap={{ xs: '8px', sm: '16px' }}
    >
      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Typography
          variant="body1"
          sx={{ fontSize: { xs: '0.9em', sm: '1rem' }, whiteSpace: 'nowrap' }}
        >
          {t('Link de acesso')}
        </Typography>

        <FormControl
          error={!!formState.errors['expires_at']}
          sx={{ alignItems: 'flex-end' }}
        >
          <Button
            onClick={handleOpenCalendar}
            sx={{ textTransform: 'none', px: 2, width: 'fit-content' }}
            startIcon={<EditOutlined />}
          >
            {t('Expira em')} {formatData(getValues('expires_at'))}
          </Button>

          {formState.errors['expires_at'] && (
            <FormHelperText error>
              {formState.errors['expires_at'].message as string}
            </FormHelperText>
          )}
        </FormControl>
      </Box>

      {frontendUrl && (
        <Box
          display="flex"
          flexDirection={{ xs: 'column', sm: 'row' }}
          alignItems="center"
          gap={2}
        >
          <Link
            component={NextLink}
            href={frontendUrl}
            underline="always"
            flex={0.8}
            color="info"
            variant="body2"
            sx={{ wordBreak: 'break-all', fontStyle: 'italic' }}
          >
            {frontendUrl}
          </Link>

          <Box flex={0.2} display="flex" justifyContent="flex-end">
            <Button
              onClick={copyLink}
              sx={{ textTransform: 'none', px: 2 }}
              startIcon={<ContentCopy />}
            >
              {t('Copiar')}
            </Button>
          </Box>
        </Box>
      )}

      {!frontendUrl && (
        <Box display="flex" justifyContent="center">
          <Button
            type="submit"
            sx={{ textTransform: 'none', px: 2 }}
            startIcon={<Add />}
          >
            {t('Gerar link de acesso')}
          </Button>
        </Box>
      )}

      <ExpirationCalendarModal
        open={openCalendar}
        onClose={handleCloseCalendar}
      />
    </Box>
  );
};

export default RegisterTokenAccessLink;
