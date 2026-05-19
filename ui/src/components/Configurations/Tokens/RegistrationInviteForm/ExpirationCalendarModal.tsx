'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Toast } from '@/lib/Toast';
import { dateZeroHour } from '@/utils';
import { Box, Button, Modal } from '@mui/material';
import { StaticDatePicker } from '@mui/x-date-pickers';

interface IExpirationCalendarModalProps {
  open: boolean;
  onClose: () => void;
}

const ExpirationCalendarModal = (props: IExpirationCalendarModalProps) => {
  const { open, onClose } = props;
  const { t } = useTranslation();
  const { control } = useFormContext();

  const actAndClose = (action: () => void) => {
    action();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'grid', placeItems: 'center' }}
    >
      <Box sx={{ width: 'fit-content' }}>
        <Controller
          control={control}
          name="expires_at"
          render={({ field: { onChange, ...field } }) => (
            <StaticDatePicker
              {...field}
              onAccept={(date) => {
                if (dateZeroHour(date).getTime() < dateZeroHour().getTime()) {
                  const message = t(
                    'A data de expiração deve ser uma data futura',
                  );
                  Toast('error', message);
                  return;
                }
                date.setHours(23, 59, 59, 999);
                actAndClose(() => onChange(date));
              }}
              sx={{ borderRadius: 2 }}
              disablePast
              slotProps={{ toolbar: { hidden: true } }}
              slots={{
                actionBar: ({ onAccept, onCancel }) => (
                  <Box
                    sx={{ justifySelf: 'end', gridColumn: '1 / 4', gridRow: 3 }}
                    display="flex"
                    gap={1}
                    p={2}
                  >
                    <Button onClick={() => actAndClose(onCancel)}>
                      {t('Cancelar')}
                    </Button>
                    <Button onClick={onAccept}>{t('Confirmar')}</Button>
                  </Box>
                ),
              }}
            />
          )}
        />
      </Box>
    </Modal>
  );
};

export default ExpirationCalendarModal;
