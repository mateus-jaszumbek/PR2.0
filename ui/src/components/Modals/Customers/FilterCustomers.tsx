import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@/theme';
import { Close, ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Divider,
  IconButton,
  Modal,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material';

interface FilterClientsProps {
  open: boolean;
  handleClose: () => void;
  dynamicFieldsOptions: { id: number; name: string }[];
  onFilterApply: (filters: { [key: number]: string }) => void;
  currentFilters: { [key: number]: string };
}

interface FilterAccordionProps {
  id: number;
  name: string;
  filterValue: string;
  onFilterChange: (id: number, value: string) => void;
}

const FilterAccordion = ({
  id,
  name,
  filterValue,
  onFilterChange,
}: FilterAccordionProps) => {
  const [localExpanded, setLocalExpanded] = useState(filterValue.trim() !== '');
  const effectiveExpanded = localExpanded;

  const handleAccordionChange = (
    _: React.SyntheticEvent,
    newExpanded: boolean,
  ) => {
    setLocalExpanded(newExpanded);
  };

  return (
    <Accordion
      expanded={effectiveExpanded}
      onChange={handleAccordionChange}
      disableGutters
      elevation={0}
      sx={{
        borderBottom: '1px solid #dddddd',
        borderRadius: '4px',
        '&:before': { display: 'none' },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMore color="primary" />}
        sx={{
          flexDirection: 'row-reverse',
          pr: 0,
          '.MuiAccordionSummary-content': {
            justifyContent: 'space-between',
            m: '0',
            alignItems: 'center',
          },
        }}
      >
        <Typography color="primary" variant="subtitle2">
          {name}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <TextField
          label={name}
          variant="standard"
          sx={{ width: { xs: '100%', md: '50%' } }}
          value={filterValue}
          onChange={(e) => onFilterChange(id, e.target.value)}
        />
      </AccordionDetails>
    </Accordion>
  );
};

export default function FilterCustomers({
  open,
  handleClose,
  dynamicFieldsOptions,
  onFilterApply,
  currentFilters,
}: FilterClientsProps) {
  const { t } = useTranslation();
  const mdDown = useMediaQuery(theme.breakpoints.down('md'));
  const [filters, setFilters] = useState<{ [key: number]: string }>(
    currentFilters,
  );

  const handleClearFilters = () => {
    setFilters({});
    onFilterApply({});
    handleClose();
  };

  const handleSearch = () => {
    onFilterApply(filters);
  };

  useEffect(() => {
    if (open) {
      setFilters(currentFilters);
    }
  }, [open, currentFilters]);

  return (
    <Modal open={open} onClose={handleClose}>
      <Box
        sx={{
          position: 'relative',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '100%', md: 900 },
          maxHeight: { xs: '100%', md: 600 },
          height: '100%',
          bgcolor: 'background.paper',
          boxShadow: 24,
          borderRadius: { xs: 0, md: '28px' },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            width: '100%',
          }}
        >
          <IconButton color="inherit" sx={{ margin: '16px 16px 0px' }}>
            <Close onClick={handleClose} />
          </IconButton>
        </Box>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '6px 24px',
          }}
        >
          <Typography sx={{ fontSize: '20px' }}>{t('Filtros')}</Typography>
          <Button
            sx={{ textTransform: 'none', marginRight: '10px' }}
            onClick={handleClearFilters}
          >
            {t('Limpar todos')}
          </Button>
        </Box>
        <Divider />
        <Box
          sx={{
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            height: 'calc(100% - 180px)',
            overflowY: 'auto',
          }}
        >
          {dynamicFieldsOptions.map((option) => (
            <FilterAccordion
              key={option.id}
              id={option.id}
              name={option.name}
              filterValue={filters[option.id] || ''}
              onFilterChange={(id, value) =>
                setFilters({ ...filters, [id]: value })
              }
            />
          ))}
        </Box>
        <Box
          display="flex"
          flexDirection={mdDown ? 'column' : 'row'}
          justifyContent="flex-end"
          alignItems="center"
          mt={8}
          gap={2}
          sx={{
            padding: '20px',
            position: 'absolute',
            bottom: 0,
            width: '100%',
            backgroundColor: 'background.paper',
            borderRadius: { xs: 0, md: '0 0 28px 28px' },
          }}
        >
          <Button
            variant="outlined"
            fullWidth
            sx={{
              textTransform: 'none',
              maxWidth: { xs: '100%', md: '190px' },
            }}
            onClick={handleClose}
          >
            {t('Cancelar')}
          </Button>
          <Button
            variant="contained"
            fullWidth
            sx={{
              textTransform: 'none',
              maxWidth: { xs: '100%', md: '190px' },
            }}
            onClick={handleSearch}
          >
            {t('Pesquisar')}
          </Button>
        </Box>
      </Box>
    </Modal>
  );
}
