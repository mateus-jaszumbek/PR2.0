import { Box, Skeleton } from '@mui/material';

type Props = { length?: number };

export default function GridSkeleton({ length = 8 }: Props) {
  const skeletons = Array.from({ length }, (_, k) => k);

  return (
    <Box display="flex" flexDirection="column" gap={1.5} mt={4}>
      {skeletons.map((skeletonNumber) => (
        <Skeleton key={skeletonNumber} variant="rectangular" height={40} />
      ))}
    </Box>
  );
}
