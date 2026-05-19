'use client';

import { useTranslation } from 'react-i18next';

import { EvolveFormState } from '@/components/Module/Form/Tabs/Evolution/';
import { ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  TextField,
  Typography,
} from '@mui/material';

interface InsertNoteProps {
  onChange: (updated: Partial<EvolveFormState>) => void;
  formState: EvolveFormState;
}

const InsertNote = ({ onChange, formState }: InsertNoteProps) => {
  const { t } = useTranslation();

  return (
    <Accordion
      disableGutters
      elevation={0}
      sx={{ '&:before': { display: 'none' } }}
      defaultExpanded
    >
      <AccordionSummary
        expandIcon={<ExpandMore color="primary" />}
        sx={{
          flexDirection: 'row-reverse',
          p: 0,
          '.MuiAccordionSummary-content': {
            justifyContent: 'space-between',
            m: '0',
            alignItems: 'center',
          },
        }}
      >
        <Typography color="primary" variant="subtitle2">
          {t('Inserir anotação')}
        </Typography>
      </AccordionSummary>

      <AccordionDetails sx={{ p: 0 }}>
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <TextField
            multiline
            minRows={3}
            maxRows={10}
            onChange={(e) => onChange({ note: e.target.value })}
            value={formState.note}
          />
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default InsertNote;
