'use client';

import { Box, LinearProgress, Typography } from '@mui/material';

interface ICustomProgressBarProps {
  value: number;
  backgroundColor?: string;
  text: string;
}

export const CustomProgressBar = (props: ICustomProgressBarProps) => {
  const { value, backgroundColor = 'inherit', text } = props;
  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <LinearProgress
        value={value}
        variant="determinate"
        color="inherit"
        sx={{
          width: '100%',
          height: '20px',
          color: '#c7c7c7ff',
          borderRadius: '40px',
          border: '1px solid rgba(0, 0, 0, 0.1)',
          '& .MuiLinearProgress-bar1': { backgroundColor },
        }}
      />

      <Typography
        variant="caption"
        color="text.primary"
        sx={{
          position: 'absolute',
          width: '100%',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
        }}
      >
        {text}
      </Typography>
    </Box>
  );
};
