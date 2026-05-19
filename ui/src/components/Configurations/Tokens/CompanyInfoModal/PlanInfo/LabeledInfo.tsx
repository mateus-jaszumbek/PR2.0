import { PropsWithChildren } from 'react';

import { Box, Typography } from '@mui/material';

type LabelledPlanInfoProps = PropsWithChildren<{
  label?: string;
}>;

function LabeledPlanInfo({ children, label }: LabelledPlanInfoProps) {
  return (
    <Box>
      {label && (
        <Typography variant="caption" color="textSecondary">
          {label}
        </Typography>
      )}

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          my: { xs: 1, md: 0.3 },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default LabeledPlanInfo;
