import { WhatsApp, EmailOutlined } from '@mui/icons-material';
import { Box, IconButton, IconButtonProps } from '@mui/material';

interface TemplateIconsProps {
  is_whatsapp_active?: boolean;
  is_email_active?: boolean;
  disablePointerEvents?: boolean;
  onClickWhatsapp?: () => void;
  onClickEmail?: () => void;
  iconButtonProps?: Partial<IconButtonProps>;
}

export function TemplateIcons({
  is_whatsapp_active,
  is_email_active,
  disablePointerEvents = true,
  onClickWhatsapp,
  onClickEmail,
  iconButtonProps,
}: TemplateIconsProps) {
  const whatsappSx = {
    pointerEvents: disablePointerEvents ? 'none' : 'auto',
    backgroundColor: '#D8EEE2',
    color: '#3CAC6F',
  } as const;
  const emailSx = {
    pointerEvents: disablePointerEvents ? 'none' : 'auto',
    backgroundColor: '#CCEEFD',
    color: '#00A8F3',
  } as const;

  return (
    <Box display="flex" gap={1}>
      <IconButton
        sx={whatsappSx}
        disabled={!is_whatsapp_active}
        onClick={onClickWhatsapp}
        {...iconButtonProps}
      >
        <WhatsApp />
      </IconButton>
      <IconButton
        sx={emailSx}
        disabled={!is_email_active}
        onClick={onClickEmail}
        {...iconButtonProps}
      >
        <EmailOutlined />
      </IconButton>
    </Box>
  );
}

export default TemplateIcons;
