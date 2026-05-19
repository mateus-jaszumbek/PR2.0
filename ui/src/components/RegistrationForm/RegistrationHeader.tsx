import { useTranslation } from 'react-i18next';

import Image from 'next/image';

import { RegistrationSteps } from '@/components/RegistrationForm';
import smallLogo from '@/images/small-logo.svg';
import { KeyboardBackspace } from '@mui/icons-material';
import {
  Box,
  IconButton,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

interface IRegistrationHeaderProps {
  currentStep: RegistrationSteps;
  onBack: () => void;
}

export default function RegistrationHeader(props: IRegistrationHeaderProps) {
  const { currentStep, onBack } = props;

  const { t } = useTranslation();

  const theme = useTheme();
  const smUp = useMediaQuery(theme.breakpoints.up('sm'));

  const isLastOrFirstStep =
    currentStep === RegistrationSteps.USER_DATA ||
    currentStep === RegistrationSteps.VERIFY_EMAIL;

  const title =
    currentStep !== RegistrationSteps.VERIFY_EMAIL
      ? t('Criar uma conta')
      : t('Acesse seu e-mail');

  const label =
    currentStep !== RegistrationSteps.VERIFY_EMAIL
      ? t(`Etapa {{step}} de 2`, { step: currentStep })
      : t('Verificação');

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: { xs: 1, sm: 0 },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: { xs: 1, sm: 1.5 },
          flexDirection: { xs: 'column', sm: 'row' },
          marginTop: { xs: isLastOrFirstStep ? 8.25 : 3.25, sm: 0 },
        }}
      >
        {!isLastOrFirstStep && (
          <IconButton
            onClick={onBack}
            sx={{ padding: 0, marginBottom: 1 }}
            aria-label={t('Voltar para a etapa anterior')}
          >
            <KeyboardBackspace sx={{ color: theme.palette.text.secondary }} />
          </IconButton>
        )}

        {!smUp && <Image src={smallLogo} alt={t('Logo')} />}

        <Typography fontWeight="medium" color="text.secondary">
          {label}
        </Typography>
      </Box>

      <Typography fontWeight="medium" fontSize={{ xs: 32, sm: 40 }}>
        {title}
      </Typography>

      {currentStep === RegistrationSteps.COMPANY_DATA && (
        <Typography variant="h6" sx={{ fontSize: 16, my: 1 }}>
          {t('Quais os dados da sua empresa?')}
        </Typography>
      )}
    </Box>
  );
}
