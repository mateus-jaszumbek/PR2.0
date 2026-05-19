import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import CustomCheckbox from '@/components/ReactHookForm/CustomCheckbox';
import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import FormFooter from '@/components/RegistrationForm/FormFooter';
import { inputCnpjMask } from '@/utils/constants';
import { InfoOutlined } from '@mui/icons-material';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';

export default function RegisterCompanyData() {
  const [openTooltips, setOpenTooltips] = useState<{
    [key: string]: boolean;
  }>({});

  const handleOpenTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: true }));
  };

  const handleCloseTooltip = (key: string) => {
    setOpenTooltips((prev) => ({ ...prev, [key]: false }));
  };
  const { t } = useTranslation();
  const { formState, watch, clearErrors } = useFormContext();

  const noCnpj = watch('no_cnpj');

  const disableInput = (name: string) => {
    return !!formState.defaultValues?.[name];
  };

  const disabledCheckbox = !!formState.defaultValues?.['cnpj'];

  return (
    <Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <CustomFormInputMask
          autoFocus
          name="cnpj"
          label={t('CNPJ')}
          mask={inputCnpjMask}
          disabled={noCnpj || disableInput('cnpj')}
        />
        <CustomTextField
          name="company_full_name"
          label={t('Razão social')}
          disabled={noCnpj || disableInput('company_full_name')}
        />
        <CustomTextField
          name="company_display_name"
          label={t('Nome fantasia')}
          disabled={noCnpj || disableInput('company_display_name')}
        />

        <Box display="flex" alignItems="center" gap={1}>
          <CustomTextField
            sx={{ width: '100%' }}
            name="initial_analysis_number"
            numbersOnly
            label={
              <Box display="flex" alignItems="center" gap={0.5}>
                {t('Identificador inicial para análise')}
                <Tooltip
                  title={
                    <>
                      <Typography fontSize={12}>
                        Este número será utilizado como identificador inicial
                        para as análises.
                      </Typography>
                    </>
                  }
                  leaveTouchDelay={4000}
                  open={openTooltips['analysis'] || false}
                  onOpen={() => handleOpenTooltip('analysis')}
                  onClose={() => handleCloseTooltip('analysis')}
                >
                  <IconButton
                    size="small"
                    sx={{ padding: '2px' }}
                    onClick={() => handleOpenTooltip('analysis')}
                    onTouchStart={() => handleOpenTooltip('analysis')}
                    onMouseLeave={() => handleCloseTooltip('analysis')}
                  >
                    <InfoOutlined sx={{ fontSize: '18px', color: '#00A8F3' }} />
                  </IconButton>
                </Tooltip>
              </Box>
            }
          />
        </Box>

        <Box display="flex" alignItems="center" gap={1}>
          <CustomTextField
            sx={{ width: '100%' }}
            numbersOnly
            name="initial_contract_number"
            label={
              <Box display="flex" alignItems="center" gap={0.5}>
                {t('Identificador inicial para contrato')}
                <Tooltip
                  title={
                    <>
                      <Typography fontSize={12}>
                        Este número será utilizado como identificador inicial
                        para os contratos.
                      </Typography>
                    </>
                  }
                  leaveTouchDelay={4000}
                  open={openTooltips['contract'] || false}
                  onOpen={() => handleOpenTooltip('contract')}
                  onClose={() => handleCloseTooltip('contract')}
                >
                  <IconButton
                    size="small"
                    sx={{ padding: '2px' }}
                    onClick={() => handleOpenTooltip('contract')}
                    onTouchStart={() => handleOpenTooltip('contract')}
                    onMouseLeave={() => handleCloseTooltip('contract')}
                  >
                    <InfoOutlined sx={{ fontSize: '18px', color: '#00A8F3' }} />
                  </IconButton>
                </Tooltip>
              </Box>
            }
          />
        </Box>

        <CustomCheckbox
          name="no_cnpj"
          label={t('Não possuo CNPJ')}
          onChange={() => clearErrors()}
          disabled={disabledCheckbox}
        />

        <FormFooter>
          <Button
            type="submit"
            variant="contained"
            loading={formState.isSubmitting}
            sx={{
              width: '100%',
              minWidth: { md: 'fit-content' },
              maxWidth: { md: '146px' },
            }}
          >
            {t('Criar conta')}
          </Button>
        </FormFooter>
      </Box>
    </Box>
  );
}
