import { useTranslation } from 'react-i18next';

import {
  IPasswordRequirements,
  PasswordRequirementCode,
} from '@/components/ReactHookForm/CustomInputPassword/utils';
import { Check, Circle } from '@mui/icons-material';
import {
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

interface IRequiredValidationRowProps {
  requirements: IPasswordRequirements[];
}

export default function PasswordRequirementsList(
  props: IRequiredValidationRowProps,
) {
  const { requirements } = props;

  const { t } = useTranslation();

  const requirementsLabelMap: Record<PasswordRequirementCode, string> = {
    min_length: t('Mínimo 8 dígitos'),
    uppercase_letter_missing: t('Letra maiúscula'),
    number_missing: t('Número'),
    special_char_missing: t('Caractere especial'),
  };

  return (
    <List sx={{ p: 0, mt: 2, display: 'grid', gridTemplateColumns: '50% 50%' }}>
      {requirements.map(({ achieved, custom_error_code, id }) => (
        <ListItem
          key={`${id}-${custom_error_code}`}
          sx={[
            { p: 0, color: 'text.secondary' },
            achieved && { color: 'successLight.main' },
          ]}
        >
          <ListItemIcon
            sx={{
              minWidth: 0,
              width: '24px',
              placeItems: 'center',
              color: 'inherit',
            }}
          >
            {achieved && <Check fontSize="inherit" sx={{ mx: 'auto' }} />}
            {!achieved && <Circle sx={{ fontSize: 5, mx: 'auto' }} />}
          </ListItemIcon>

          <ListItemText
            primary={requirementsLabelMap[custom_error_code]}
            slotProps={{
              primary: { component: Typography, variant: 'caption' },
            }}
          />
        </ListItem>
      ))}
    </List>
  );
}
