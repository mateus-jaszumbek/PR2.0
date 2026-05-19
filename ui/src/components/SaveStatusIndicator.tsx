import React from 'react';

import CloudDoneOutlined from '@mui/icons-material/CloudDoneOutlined';
import Loop from '@mui/icons-material/Loop';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

interface SaveStatusIndicatorProps {
  isLoadingEdit: boolean;
}

const SaveStatusIndicator: React.FC<SaveStatusIndicatorProps> = ({
  isLoadingEdit,
}) => {
  return isLoadingEdit ? (
    <Box display="flex" gap={1} alignItems="center">
      <Loop fontSize="small" sx={{ color: 'text.secondary' }} />
      <Typography variant="caption" color="textSecondary">
        Salvando...
      </Typography>
    </Box>
  ) : (
    <Box display="flex" gap={1} alignItems="center">
      <CloudDoneOutlined fontSize="small" sx={{ color: 'text.secondary' }} />
    </Box>
  );
};

export default SaveStatusIndicator;
