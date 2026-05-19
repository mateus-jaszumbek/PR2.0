'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import { getWorkflowLabel, NumberTag } from '@/components/Module/List';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { IModule } from '@/types/api/module';
import { ROUTES } from '@/utils/constants';
import { getModuleList } from '@/utils/module';
import { Add, Close, ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Fade,
  IconButton,
  Modal,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
} from '@mui/material';

interface INewCustomerModalProps {
  open: boolean;
  onClose: () => void;
  nameCustomer?: string;
  cpfCustomer?: string;
  idCustomer?: number;
}

const AnalysisCustomers = (props: INewCustomerModalProps) => {
  const { open, onClose, nameCustomer, cpfCustomer, idCustomer } = props;
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const { setIsLoading } = useLoading();
  const [currentPage] = useState(1);
  const [analysisCustomers, setAnalysisCustomers] = useState<IModule[]>([]);

  useEffect(() => {
    if (!open) return;
    const fetchAnalysis = async () => {
      setIsLoading(true);
      const [response, error] = await getModuleList({
        customer: idCustomer ? String(idCustomer) : '',
      }).finally(() => setIsLoading(false));

      if (error) {
        Toast('error', error.message);
        return;
      }

      setAnalysisCustomers(response.results);
    };
    fetchAnalysis();

    return () => setAnalysisCustomers([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, currentPage]);

  const getNewAnalysisHref = () => {
    const params = new URLSearchParams();
    if (nameCustomer) params.append('name', nameCustomer);
    if (cpfCustomer) params.append('cpf', cpfCustomer);
    if (idCustomer) params.append('id', String(idCustomer));
    return `${ROUTES.analysis.new}?${params.toString()}`;
  };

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
            width: { xs: '100%', md: 900 },
            height: '100%',
            maxHeight: { xs: '100%', md: 600 },
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <IconButton
            onClick={onClose}
            sx={{ position: 'absolute', top: 16, right: 16 }}
          >
            <Close />
          </IconButton>

          <Typography
            variant="h6"
            component="h1"
            sx={{ padding: '24px 24px 0 24px' }}
          >
            {nameCustomer}
          </Typography>

          <Accordion
            defaultExpanded
            disableGutters
            elevation={0}
            sx={{ '&:before': { display: 'none' } }}
          >
            <AccordionSummary
              expandIcon={<ExpandMore color="primary" />}
              sx={{
                flexDirection: 'row-reverse',
                '.MuiAccordionSummary-content': {
                  justifyContent: 'space-between',
                  m: '0',
                  alignItems: 'center',
                },
              }}
            >
              <Typography
                color="primary.main"
                variant="subtitle1"
                fontWeight="medium"
                sx={{ ml: 1 }}
              >
                {t('Análise de crédito')}
              </Typography>
              {mdUp && (
                <Button
                  LinkComponent={NextLink}
                  href={getNewAnalysisHref()}
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={(e) => e.stopPropagation()}
                >
                  {t('Cadastrar análise')}
                </Button>
              )}
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              {analysisCustomers.length === 0 ? (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    p: 2,
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    {t('Nenhuma análise encontrada.')}
                  </Typography>
                </Box>
              ) : (
                <TableContainer component={Paper}>
                  <Table stickyHeader={false}>
                    <TableHead>
                      <TableRow>
                        <TableCell
                          sx={{
                            pl: 3,
                            py: 0.5,
                            color: 'text.secondary',
                            fontSize: 13,
                            minWidth: 160,
                            width: 160,
                          }}
                        >
                          {t('Número')}
                        </TableCell>
                        <TableCell
                          sx={{
                            py: 0.5,
                            color: 'text.secondary',
                            fontSize: 13,
                            width: 160,
                          }}
                        >
                          {t('Data')}
                        </TableCell>
                        <TableCell
                          sx={{
                            py: 0.5,
                            color: 'text.secondary',
                            fontSize: 13,
                          }}
                        >
                          {t('Etapa')}
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {analysisCustomers.map((analysis) => (
                        <TableRow key={analysis.id}>
                          <TableCell sx={{ pl: 2, fontSize: 13 }}>
                            <NumberTag number={analysis.number} />
                          </TableCell>

                          <TableCell sx={{ p: 1, fontSize: 13 }}>
                            {analysis.created_at
                              ? new Date(
                                  analysis.created_at,
                                ).toLocaleDateString()
                              : '-'}
                          </TableCell>

                          <TableCell sx={{ pr: 2, fontSize: 13 }}>
                            {analysis.current_stage
                              ? getWorkflowLabel(analysis.current_stage)
                              : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </AccordionDetails>
            {!mdUp && (
              <Button
                LinkComponent={NextLink}
                href={getNewAnalysisHref()}
                variant="outlined"
                startIcon={<Add />}
                onClick={(e) => e.stopPropagation()}
                sx={{ mt: 2, mx: 2, width: 'calc(100% - 32px)' }}
              >
                {t('Cadastrar análise')}
              </Button>
            )}
          </Accordion>
          {/* TODO: Adicionar exibição de contratos do cliente aqui */}
          {/* <Accordion
            defaultExpanded
            disableGutters
            elevation={0}
            sx={{ mt: 4, '&:before': { display: 'none' } }}
          >
            <AccordionSummary
              expandIcon={<ExpandMore color="primary" />}
              sx={{
                flexDirection: 'row-reverse',
                '.MuiAccordionSummary-content': {
                  justifyContent: 'space-between',
                  m: '0',
                  alignItems: 'center',
                },
              }}
            >
              <Typography
                color="primary.main"
                variant="subtitle1"
                fontWeight="medium"
                sx={{ ml: 1 }}
              >
                {t('Contratos')}
              </Typography>
              {mdUp && (
                <Button
                  LinkComponent={NextLink}
                  href={ROUTES.contracts.new}
                  variant="outlined"
                  startIcon={<Add />}
                  onClick={(e) => e.stopPropagation()}
                >
                  {t('Cadastrar contrato')}
                </Button>
              )}
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              <TableContainer component={Paper}>
                <Table stickyHeader={false}>
                  <TableHead>
                    <TableRow>
                      <TableCell
                        sx={{
                          pl: 3,
                          py: 0.5,
                          color: 'text.secondary',
                          fontSize: 13,
                          minWidth: 160,
                          width: 160,
                        }}
                      >
                        Número
                      </TableCell>
                      <TableCell
                        sx={{
                          py: 0.5,
                          color: 'text.secondary',
                          fontSize: 13,
                          width: 160,
                        }}
                      >
                        Data
                      </TableCell>
                      <TableCell
                        sx={{
                          py: 0.5,
                          color: 'text.secondary',
                          fontSize: 13,
                        }}
                      >
                        Etapa
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {analysisCustomers.map((analysis) => (
                      <TableRow key={analysis.id}>
                        <TableCell sx={{ pl: 2, fontSize: 13 }}>
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1,
                              backgroundColor: 'primary.light',
                              borderRadius: '100px',
                              px: 1.5,
                              py: 0.5,
                            }}
                          >
                            <AddCircle sx={{ fontSize: '18px', margin: 0 }} />
                            <Typography
                              variant="caption"
                              sx={{ lineHeight: 0 }}
                            >
                              000012345A
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ p: 1, fontSize: 13 }}>
                          {analysis.created_at
                            ? new Date(analysis.created_at).toLocaleDateString()
                            : '-'}
                        </TableCell>
                        <TableCell sx={{ pr: 2, fontSize: 13 }}>
                          1.07 - Aprovada
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </AccordionDetails>
            {!mdUp && (
              <Button
                LinkComponent={NextLink}
                href={ROUTES.contracts.new}
                variant="outlined"
                startIcon={<Add />}
                onClick={(e) => e.stopPropagation()}
                sx={{ mt: 2, mx: 2, width: 'calc(100% - 32px)' }}
              >
                {t('Cadastrar contrato')}
              </Button>
            )}
          </Accordion> */}
        </Box>
      </Fade>
    </Modal>
  );
};

export default AnalysisCustomers;
