'use client';

import { useTranslation } from 'react-i18next';

import CompanyInfoDetails from '@/components/Configurations/Tokens/CompanyInfoModal/InfoDetails';
import CompanyPlanInfo from '@/components/Configurations/Tokens/CompanyInfoModal/PlanInfo';
import { RegisteredCompanyDetailsProvider } from '@/contexts/RegisteredCompanyDetails';
import { Close } from '@mui/icons-material';
import {
  Box,
  Fade,
  IconButton,
  Modal,
  Typography,
  useMediaQuery,
} from '@mui/material';

interface ICompanyInfoModalProps {
  open: boolean;
  companyId: number;
  onClose: () => void;
}

const CompanyInfoModal = (props: ICompanyInfoModalProps) => {
  const { open, companyId, onClose } = props;
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  return (
    <Modal
      open={open}
      onClose={onClose}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Fade in={open}>
        <Box
          sx={{
            display: 'flex',
            backgroundColor: 'background.paper',
            width: { xs: '100%', md: 'min(95%, 950px)' },
            height: { xs: '100%', md: 'auto' },
            maxHeight: { xs: '100%', md: '95vh' },
            minHeight: { xs: '90vh', md: 'min(740px, 90%)' },
            borderRadius: { md: 3.5 },
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <RegisteredCompanyDetailsProvider>
            <Box
              sx={{
                backgroundColor: 'background.paper',
                zIndex: 2,
                display: 'flex',
                width: 'calc(100% - 24px)',
                justifyContent: 'space-between',
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
                top: 0,
                pt: 2.5,
                pb: 1,
              }}
            >
              <Typography
                variant="h6"
                component="h1"
                sx={{ color: 'text.primary' }}
              >
                {`${t('Empresa')} ${companyId}`}
              </Typography>

              <IconButton onClick={onClose} sx={{ mr: -1, mt: -1 }}>
                <Close />
              </IconButton>
            </Box>

            <Box
              sx={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                p: 3,
                maxHeight: '100%',
                overflowY: 'auto',
                scrollbarWidth: 'thin',
                pt: 8,
              }}
            >
              <Box
                display="flex"
                flexDirection="column"
                sx={[{ width: '100%', height: '100%' }]}
              >
                <Box display="flex" gap={3} flex={1}>
                  <Box flex={{ xs: 1, md: 0.68 }}>
                    <CompanyInfoDetails companyId={companyId} />
                  </Box>

                  {mdUp && (
                    <Box flex={{ xs: 1, md: 0.32 }}>
                      <Box
                        sx={{
                          height: 'fit-content',
                          minHeight: '400px',
                          border: '1px solid #0000001A',
                          borderRadius: 3,
                          p: 2,
                        }}
                      >
                        <CompanyPlanInfo companyId={companyId} />
                      </Box>
                    </Box>
                  )}
                </Box>
              </Box>
            </Box>
          </RegisteredCompanyDetailsProvider>
        </Box>
      </Fade>
    </Modal>
  );
};

export default CompanyInfoModal;
