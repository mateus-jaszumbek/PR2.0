'use client';
import { ReactNode, useState } from 'react';

import { WarningRounded } from '@mui/icons-material';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';

interface IRowProps {
  children?: ReactNode;
}

function RowContainer({ children }: IRowProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 1,
      }}
    >
      {children}
    </Box>
  );
}

function RowDescription({ children }: IRowProps) {
  return (
    <Typography
      variant="body2"
      color="text.secondary"
      sx={{ whiteSpace: 'nowrap' }}
    >
      {children}
    </Typography>
  );
}

function RowValue({ children }: IRowProps) {
  return (
    <Typography
      variant="body2"
      display="flex"
      alignItems="center"
      gap={0.5}
      sx={{ textAlign: 'right' }}
    >
      {children}
    </Typography>
  );
}

function RowTooltipWarning({ title }: { title: ReactNode }) {
  const [open, setOpen] = useState(false);

  const handleClose = () => setOpen(false);
  const handleOpen = () => setOpen(true);

  return (
    <Tooltip
      title={title}
      open={open}
      onOpen={handleOpen}
      onClose={handleClose}
    >
      <IconButton size="small" sx={{ padding: '2px' }} onClick={handleOpen}>
        <WarningRounded fontSize="small" color="warning" />
      </IconButton>
    </Tooltip>
  );
}

const Row = {
  Container: RowContainer,
  Description: RowDescription,
  Value: RowValue,
  TooltipWarning: RowTooltipWarning,
};

export default Row;
