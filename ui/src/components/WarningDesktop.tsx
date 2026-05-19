'use client';
import React from 'react';

import { Box, Typography } from '@mui/material';

interface WarningDesktopProps {
  description: string;
}

const WarningDesktop = ({ description }: WarningDesktopProps) => {
  return (
    <Box
      sx={{
        minHeight: 'calc(100% - 80px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        p: 4,
      }}
    >
      <Typography variant="h5" color="text.primary" gutterBottom>
        Acesse esta página apenas em um computador
      </Typography>
      <Typography variant="body1" color="text.secondary">
        {description}
      </Typography>
    </Box>
  );
};

export default WarningDesktop;
