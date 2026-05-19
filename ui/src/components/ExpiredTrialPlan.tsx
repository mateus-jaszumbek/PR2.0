'use client';
import { Trans, useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import { generateWhatsappURL } from '@/utils';
import { ErrorOutline } from '@mui/icons-material';
import { Box, Button, Typography } from '@mui/material';

const ExpiredTrialPlan = () => {
  const { t } = useTranslation();

  const whatsappUrl = generateWhatsappURL(
    '5511999999999',
    t('Olá, gostaria de saber mais sobre os planos disponíveis!'),
  );

  return (
    <Box
      sx={{
        m: '0 auto',
        width: 'min(542px,100%)',
        display: 'flex',
        alignItems: 'center',
        flexDirection: 'column',
        textAlign: 'center',
        gap: 3,
      }}
    >
      <ErrorOutline sx={{ fontSize: '80px' }} color="primary" />

      <Typography component="h1" variant="h5" fontWeight={500}>
        {t('Plano teste expirou!')}
      </Typography>

      <Typography variant="body1">
        <Trans>
          Esperamos que tenha aproveitado sua experiência com nosso sistema!
          <br />
          Informamos que sua assinatura do {''}
          <strong>plano de teste</strong> foi {''}
          <strong>finalizada</strong>.
        </Trans>
      </Typography>

      <Typography variant="body1">
        <Trans>
          Para continuar utilizando todos os recursos sem interrupções, fale com
          um de nossos especialistas e escolha um de nossos {''}
          <strong>planos disponíveis</strong> e renove sua {''}
          <strong>assinatura</strong> agora mesmo.
        </Trans>
      </Typography>

      <Button
        variant="contained"
        LinkComponent={NextLink}
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        sx={{ textTransform: 'none', width: { xs: '100%', sm: '340px' } }}
      >
        <Trans>Falar com o seu vendedor</Trans>
      </Button>
    </Box>
  );
};

export default ExpiredTrialPlan;
