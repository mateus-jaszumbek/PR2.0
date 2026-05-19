import { useTranslation } from 'react-i18next';

import PlanForm, {
  SubmittedPlan,
} from '@/components/Configurations/Plans/PlanForm';
import { IPlan } from '@/types/api/plans';
import { Close } from '@mui/icons-material';
import { Box, BoxProps, IconButton, Modal, Typography } from '@mui/material';

interface Props {
  open: boolean;
  initialPlan: IPlan | null;
  onClose: () => void;
  onSubmit: (plan: SubmittedPlan) => void;
}

const PlanFormModal = ({ initialPlan, open, onClose, onSubmit }: Props) => {
  const { t } = useTranslation();

  const isEditingPlan = Boolean(initialPlan);

  return (
    <Modal
      open={open}
      onClose={onClose}
      disableAutoFocus
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginY: { xs: 0, md: 4 },
      }}
    >
      <Container>
        <Box
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            scrollbarWidth: 'thin',
            p: '24px',
            position: 'relative',
          }}
        >
          <IconButton
            onClick={onClose}
            sx={{ position: 'absolute', top: 16, right: 16 }}
          >
            <Close />
          </IconButton>

          <Typography variant="h6" component="h1">
            {isEditingPlan ? t('Editar plano') : t('Novo plano')}
          </Typography>

          <Box sx={{ mt: 2, flex: 1 }}>
            <PlanForm
              initialPlan={initialPlan}
              onCancel={onClose}
              onSubmit={onSubmit}
            />
          </Box>
        </Box>
      </Container>
    </Modal>
  );
};

function Container(props: BoxProps) {
  return (
    <Box
      {...props}
      sx={{
        ...props.sx,
        borderRadius: { md: 3.5 },
        backgroundColor: 'background.paper',
        width: { xs: '100%', md: 'min(95%, 950px)' },
        height: { xs: '100%', md: 'min(920px, 100%)' },
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        scrollbarWidth: 'thin',
        gap: 2,
      }}
    />
  );
}

export default PlanFormModal;
