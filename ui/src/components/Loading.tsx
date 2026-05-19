import { useTranslation } from 'react-i18next';

import { theme } from '@/theme';
import { Box, CircularProgress, Modal } from '@mui/material';

interface ILoadingProps {
  overlayScreen?: boolean;
  isLoading?: boolean;
}

const Loading = (props: ILoadingProps) => {
  const { overlayScreen = false, isLoading = false } = props;
  const { t } = useTranslation();

  if (!isLoading) return null;

  return (
    <Modal
      open={isLoading}
      sx={{ width: '100%', height: '100%' }}
      disableAutoFocus
      disableScrollLock
    >
      <Box
        width="100%"
        height="100%"
        sx={[
          { display: 'grid', placeItems: 'center' },
          overlayScreen && { backgroundColor: 'background.paper' },
        ]}
      >
        <CircularProgress
          size={80}
          sx={{ color: theme.palette.primary.main }}
          aria-label={t(
            'Um circulo rodando na cor azul, representando o carregamento da página',
          )}
        />
      </Box>
    </Modal>
  );
};

export default Loading;
