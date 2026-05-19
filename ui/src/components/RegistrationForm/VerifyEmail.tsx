import { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import FormFooter from '@/components/RegistrationForm/FormFooter';
import { Box, Button, Typography } from '@mui/material';

interface IVerifyEmailProps {
  email: string;
  onClickAccessAccount: (e: MouseEvent<HTMLButtonElement>) => void;
}

export default function VerifyEmail({
  email,
  onClickAccessAccount,
}: IVerifyEmailProps) {
  const { t } = useTranslation();

  return (
    <Box
      sx={{
        width: { xs: '100%', sm: '472px' },
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
      }}
    >
      <Typography variant="body2">
        {t('Foi enviado um e-mail de verificação para')}{' '}
        <em
          style={{
            textDecoration: 'underline',
            fontWeight: 'bold',
            opacity: 0.5,
          }}
        >
          {email}
        </em>
      </Typography>

      <Typography variant="body2">
        {t(
          'Acesse sua caixa de entrada e siga as instruções para acessar sua conta.',
        )}
      </Typography>

      <FormFooter>
        <Button
          onClick={onClickAccessAccount}
          variant="contained"
          sx={{
            minWidth: { md: 'fit-content' },
            width: { xs: '100%', md: '146px' },
          }}
        >
          {t('Acessar conta')}
        </Button>
      </FormFooter>
    </Box>
  );
}
