'use client';

import { ReactNode } from 'react';
import { useState } from 'react';

import useDebounce from '@/hooks/useDebounce';
import { ExpandMore } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Typography,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface IDynamicGroupProps {
  groupName: string;
  children?: ReactNode;
  showBottomLine?: boolean;
}

const lineStyle = {
  borderRadius: '0 !important',
  borderBottom: '1px solid rgba(0, 0, 0, 0.07)',
  '&.Mui-expanded': { borderBottom: 'none' },
};

const DynamicGroup = (props: IDynamicGroupProps) => {
  const { groupName, children, showBottomLine = false } = props;
  const [expanded, setExpanded] = useState(true);
  const debouncedExpanded = useDebounce(expanded);

  return (
    <Grid size={12}>
      <Accordion
        expanded={expanded}
        onChange={(_, isExpanded) => setExpanded(isExpanded)}
        disableGutters
        elevation={0}
        sx={[{ '&:before': { display: 'none' } }, showBottomLine && lineStyle]}
      >
        <AccordionSummary
          expandIcon={<ExpandMore color="primary" />}
          sx={{
            flexDirection: 'row-reverse',
            p: 0,
            '.MuiAccordionSummary-content': {
              justifyContent: 'space-between',
              alignItems: 'center',
              m: '0',
            },
          }}
        >
          <Typography color="primary" variant="subtitle2">
            {groupName}
          </Typography>
        </AccordionSummary>

        <AccordionDetails sx={{ p: 0 }}>
          <Grid
            container
            spacing={4}
            sx={[!debouncedExpanded && !expanded && { display: 'none' }]}
          >
            {children}
          </Grid>
        </AccordionDetails>
      </Accordion>
    </Grid>
  );
};

export default DynamicGroup;
