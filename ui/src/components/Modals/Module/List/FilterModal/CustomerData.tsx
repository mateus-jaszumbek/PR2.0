'use client';

import { useTranslation } from 'react-i18next';

import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { inputCpfMask } from '@/utils/constants';
import Grid from '@mui/material/Grid2';

const ModuleCustomerDataFilter = () => {
  const { t } = useTranslation();

  return (
    <Grid container columns={12} spacing={2.5}>
      <Grid size={{ xs: 12, md: 6 }}>
        <CustomTextField label={t('Cliente')} name="customer__name" fullWidth />
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <CustomFormInputMask
          label={t('CPF')}
          name="customer__cpf"
          mask={inputCpfMask}
          fullWidth
        />
      </Grid>
    </Grid>
  );
};

export default ModuleCustomerDataFilter;
