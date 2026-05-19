'use client';

import { ReactNode } from 'react';

import Grid from '@mui/material/Grid2';

interface IDynamicTabProps {
  children?: ReactNode;
}

const DynamicTab = ({ children }: IDynamicTabProps) => {
  return (
    <Grid container rowSpacing={1} columnSpacing={4}>
      {children}
    </Grid>
  );
};

export default DynamicTab;
