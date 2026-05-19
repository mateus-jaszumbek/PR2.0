'use client';
import { useState } from 'react';

import {
  ClickAwayListener,
  Tooltip,
  Typography,
  TypographyOwnProps,
  useMediaQuery,
} from '@mui/material';

interface CustomizedTooltipProps {
  title?: string;
  sxTypography?: TypographyOwnProps;
}

export default function EllipsisTooltip({
  title,
  sxTypography,
}: CustomizedTooltipProps) {
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [openTooltips, setOpenTooltips] = useState(false);

  const handleOpenTooltip = () => {
    setOpenTooltips(true);
  };

  const handleCloseTooltip = () => {
    setOpenTooltips(false);
  };

  return (
    <ClickAwayListener onClickAway={handleCloseTooltip}>
      <Tooltip
        title={title}
        placement={'bottom'}
        leaveTouchDelay={4000}
        open={openTooltips}
        onOpen={handleOpenTooltip}
        onClose={handleCloseTooltip}
        slotProps={
          !mdUp
            ? {
                popper: {
                  modifiers: [
                    {
                      name: 'offset',
                      options: { offset: [50, 0] },
                    },
                  ],
                },
              }
            : undefined
        }
        sx={{ display: 'flex' }}
      >
        <Typography
          onClick={() => {
            if (!mdUp) {
              handleOpenTooltip();
            }
          }}
          variant="caption"
          color="text.primary"
          sx={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            ...sxTypography,
          }}
        >
          {title}
        </Typography>
      </Tooltip>
    </ClickAwayListener>
  );
}
