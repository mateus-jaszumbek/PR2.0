import { useState, useRef } from 'react';

import { KeyboardArrowDownOutlined } from '@mui/icons-material';
import {
  Button,
  Grow,
  Paper,
  Popper,
  ClickAwayListener,
  MenuList,
  MenuItem,
  ButtonProps,
  PopperProps,
} from '@mui/material';

interface Option<Value extends string | number> {
  label: string;
  value: Value;
}

interface DropdownSelectProps<Value extends string | number> {
  options: Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  fullWidth?: boolean;
  minHeight?: number;
  variant?: 'outlined' | 'contained' | 'text';
  slotProps?: { button?: ButtonProps; popper?: PopperProps };
}

const DropdownSelect = <Value extends string | number>(
  props: DropdownSelectProps<Value>,
) => {
  const {
    options,
    value,
    onChange,
    variant = 'outlined',
    fullWidth = false,
    minHeight = 32,
    slotProps,
  } = props;

  const { button, popper } = slotProps ?? {};

  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLButtonElement | null>(null);

  const handleToggle = () => setOpen((prev) => !prev);
  const handleClose = () => setOpen(false);

  const currentLabel = options.find((opt) => opt.value === value)?.label ?? '';
  const currentWidth =
    anchorRef.current && currentLabel ? anchorRef.current.offsetWidth : 'auto';

  return (
    <>
      <Button
        ref={anchorRef}
        onClick={handleToggle}
        variant={variant}
        startIcon={<KeyboardArrowDownOutlined />}
        fullWidth={fullWidth}
        sx={{
          textTransform: 'none',
          minHeight,
          maxWidth: 'fit-content',
          ...button?.sx,
        }}
        {...button}
      >
        {currentLabel}
      </Button>

      <Popper
        open={open}
        anchorEl={anchorRef.current}
        placement="bottom-start"
        transition
        disablePortal
        sx={{ zIndex: 2, width: currentWidth, ...popper?.sx }}
        {...popper}
      >
        {({ TransitionProps, placement }) => (
          <Grow
            {...TransitionProps}
            style={{
              transformOrigin:
                placement === 'bottom-start' ? 'left top' : 'left bottom',
            }}
          >
            <Paper elevation={4} sx={{ boxShadow: 6 }}>
              <ClickAwayListener onClickAway={handleClose}>
                <MenuList autoFocusItem>
                  {options.map((option) => (
                    <MenuItem
                      key={option.value}
                      selected={option.value === value}
                      onClick={() => {
                        if (value !== option.value) {
                          onChange(option.value);
                        }
                        handleClose();
                      }}
                    >
                      {option.label}
                    </MenuItem>
                  ))}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </>
  );
};

export default DropdownSelect;
