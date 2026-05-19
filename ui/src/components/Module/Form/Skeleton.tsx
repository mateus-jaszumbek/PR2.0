import { Box, Skeleton } from '@mui/material';

const ModulesFormSkeleton = () => {
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <Skeleton variant="rectangular" height={40} />
      <Skeleton variant="text" width="40%" />

      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(2, 1fr)' }}
      >
        <Skeleton variant="rectangular" height={40} />
        <Skeleton variant="rectangular" height={40} />
      </Box>

      <Skeleton variant="text" width="20%" />
      <Box
        sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(2, 1fr)' }}
      >
        <Skeleton variant="rectangular" height={150} />
        <Skeleton variant="rectangular" height={150} />
      </Box>

      <Skeleton variant="text" width="20%" />
      <Skeleton variant="rectangular" height={150} />
    </Box>
  );
};

export default ModulesFormSkeleton;
