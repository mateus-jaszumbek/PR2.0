import { ReactNode } from 'react';

import { Box } from '@mui/material';

interface IFormFooterProps {
  children?: ReactNode;
}

export default function FormFooter({ children }: IFormFooterProps) {
  return (
    <Box
      sx={{
        gap: 3,
        width: '100%',
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'column-reverse' },
        alignItems: { xs: 'center', sm: 'flex-end' },
        my: { xs: 3, sm: 1 },
      }}
    >
      {children}
    </Box>
  );
}
