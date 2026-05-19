import { ReactNode } from 'react';

import Row from '@/components/InformationRows/Row';
import { stringToKebabCase } from '@/utils/index';
import { Box, BoxProps } from '@mui/material';

type Row = {
  label?: string | number | ReactNode;
  value?: string | number | ReactNode;
  warningTooltip?: ReactNode;
};

interface IInformationRowsProps extends BoxProps {
  rows: Row[];
  children?: ReactNode;
}

const InformationRows = (props: IInformationRowsProps) => {
  const { rows, children, sx, ...boxProps } = props;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        width: '100%',
        ...sx,
      }}
      {...boxProps}
    >
      {rows.map(({ label, value, warningTooltip }, i) => (
        <Row.Container
          key={`${i.toString()}-${stringToKebabCase(label?.toString() || '')}`}
        >
          {typeof label === 'string' || typeof label === 'number' ? (
            <Row.Description>{label}</Row.Description>
          ) : (
            label
          )}

          {typeof value === 'string' || typeof value === 'number' ? (
            <Row.Value>
              {warningTooltip && <Row.TooltipWarning title={warningTooltip} />}
              {value && value}
              {!value && '-'}
            </Row.Value>
          ) : (
            <Box
              display="flex"
              justifyContent="flex-end"
              width="100%"
              sx={{ overflow: 'hidden' }}
            >
              {warningTooltip && <Row.TooltipWarning title={warningTooltip} />}
              {value && value}
              {!value && '-'}
            </Box>
          )}
        </Row.Container>
      ))}

      {children}
    </Box>
  );
};

export default InformationRows;
