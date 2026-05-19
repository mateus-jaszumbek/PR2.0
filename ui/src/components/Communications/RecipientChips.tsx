import { Button, ButtonProps, Box } from '@mui/material';

interface RecipientChipsProps {
  send_to_client?: boolean;
  send_to_responsible?: boolean;
  send_to_partner?: boolean;
  labels?: {
    client?: string;
    responsible?: string;
    partner?: string;
  };
  buttonProps?: Partial<ButtonProps>;
}

const defaultLabels = {
  client: 'Cliente',
  responsible: 'Responsável',
  partner: 'Parceiro',
};

export function RecipientChips({
  send_to_client,
  send_to_responsible,
  send_to_partner,
  labels = defaultLabels,
  buttonProps,
}: RecipientChipsProps) {
  const commonSx = {
    color: 'primary.main',
    borderColor: 'primary.main',
    pointerEvents: 'none',
    minHeight: '22px',
    p: '2px 10px',
  } as const;

  return (
    <Box display="flex" gap={1}>
      {send_to_client && (
        <Button variant="outlined" sx={commonSx} {...buttonProps}>
          {labels.client}
        </Button>
      )}
      {send_to_responsible && (
        <Button variant="outlined" sx={commonSx} {...buttonProps}>
          {labels.responsible}
        </Button>
      )}
      {send_to_partner && (
        <Button variant="outlined" sx={commonSx} {...buttonProps}>
          {labels.partner}
        </Button>
      )}
    </Box>
  );
}

export default RecipientChips;
