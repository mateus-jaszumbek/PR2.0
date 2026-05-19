'use client';

import { useTranslation } from 'react-i18next';

import CustomerForm from '@/components/Customers/CustomerForm';
import { CustomerWithSimpleField } from '@/types/api/customers';
import { Close } from '@mui/icons-material';
import { Box, Fade, IconButton, Modal, Typography } from '@mui/material';

interface INewCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onCreateSuccess: (customer: CustomerWithSimpleField) => void;
  initialDynamicFields?: Record<string, string>;
}

const NewCustomerModal = (props: INewCustomerModalProps) => {
  const { open, onClose, onCreateSuccess, initialDynamicFields } = props;
  const { t } = useTranslation();

  return (
    <Modal
      open={open}
      onClose={onClose}
      disableAutoFocus
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Fade in={open}>
        <Box
          sx={{
            position: 'relative',
            borderRadius: { md: 3.5 },
            backgroundColor: 'background.paper',
            width: { xs: '100%', md: 'min(95%, 1000px)' },
            height: { xs: '100%', md: 'min(900px, 100%)' },
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            p: 3,
          }}
        >
          <IconButton
            onClick={onClose}
            aria-label="close"
            sx={{ position: 'absolute', top: 16, right: 16 }}
          >
            <Close />
          </IconButton>

          <Typography variant="h6" component="h1">
            {t('Novo cliente')}
          </Typography>

          <CustomerForm
            onSuccess={onCreateSuccess}
            initialFormData={initialDynamicFields}
            fixedButton
          />
        </Box>
      </Fade>
    </Modal>
  );
};

export default NewCustomerModal;
