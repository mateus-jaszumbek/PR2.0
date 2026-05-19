'use client';
import { ReactNode } from 'react';

import Image from 'next/image';

import CloseIcon from '@mui/icons-material/Close';
import {
  Box,
  Button,
  ButtonProps,
  IconButton,
  Modal,
  Typography,
} from '@mui/material';

interface IModalDefaultProps {
  isOpen: boolean;
  onClose: () => void;
  src?: string;
  alt?: string;
  title?: string;
  subtitle?: ReactNode;
  primaryTextButton?: string;
  secondaryTextButton?: string;
  primaryButtonProps?: ButtonProps;
  secondaryButtonProps?: ButtonProps;
  children?: ReactNode;
}

export default function ModalDefault({
  isOpen,
  onClose,
  src,
  alt,
  title,
  subtitle,
  primaryTextButton,
  secondaryTextButton,
  primaryButtonProps,
  secondaryButtonProps,
  children,
}: IModalDefaultProps) {
  return (
    <>
      <Modal
        open={isOpen}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box
          sx={{
            textAlign: 'center',
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '90%', sm: 434 },
            bgcolor: 'background.paper',
            boxShadow: 24,
            py: 3,
            px: 2,
            borderRadius: '28px',
          }}
        >
          <Box sx={{ position: 'absolute', right: 16, top: 16 }}>
            <IconButton
              size="small"
              color="inherit"
              onClick={onClose}
              aria-label="button-close-modal"
            >
              <CloseIcon />
            </IconButton>
          </Box>
          <Box sx={{ mt: 3 }}>
            {src && (
              <Image width={231} height={149} src={src} alt={alt || ''} />
            )}
          </Box>
          <Typography sx={{ mt: 2 }} variant="h6" component="h3">
            {title}
          </Typography>
          <Typography
            variant="body2"
            component="h6"
            sx={{ my: 1, hyphens: 'none', opacity: '0.7' }}
          >
            {subtitle}
          </Typography>
          {children}
          {primaryTextButton && (
            <Button
              {...primaryButtonProps}
              variant={primaryButtonProps?.variant || 'contained'}
              fullWidth
              sx={{ mt: 2, textTransform: 'none' }}
            >
              {primaryTextButton}
            </Button>
          )}
          {secondaryTextButton && (
            <Button
              {...secondaryButtonProps}
              variant={secondaryButtonProps?.variant || 'text'}
              fullWidth
              sx={{ mt: 2, textTransform: 'none' }}
            >
              {secondaryTextButton}
            </Button>
          )}
        </Box>
      </Modal>
    </>
  );
}

export type { IModalDefaultProps };
