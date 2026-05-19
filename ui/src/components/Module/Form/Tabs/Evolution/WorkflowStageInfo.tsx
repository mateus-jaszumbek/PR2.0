'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import EllipsisTooltip from '@/components/EllipsisTooltip';
import { useAuth } from '@/contexts/AuthContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { formatShortDate } from '@/utils';
import {
  Box,
  LinearProgress,
  Tooltip,
  Typography,
  useMediaQuery,
  ClickAwayListener,
} from '@mui/material';

const WorkflowStageInfo = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { module } = useModulesForm();
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const [openTooltipCurrentReason, setOpenTooltipCurrentReason] =
    useState(false);

  const { language_preference } = user ?? {};

  const currentStage = module?.current_stage || null;

  const toggleMobileReasonTooltip = () => {
    if (!isMobile) return;
    setOpenTooltipCurrentReason((prev) => !prev);
  };

  const currentDeadlineAt = useMemo(() => {
    if (!module?.current_deadline_at) return '-';
    return formatShortDate(module.current_deadline_at, language_preference);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStage]);

  const stageName = currentStage?.name
    ? `${currentStage.position} - ${currentStage.name}`
    : '-';

  const progressPercent = Number(module?.current_progress_percent) || 0;
  const progressDays = module?.current_time_elapsed_days || 0;
  const currentTotalDeadlineDays = Number(module?.current_deadline_days) || 0;

  const normalizedProgressDays = useMemo(() => {
    if (currentTotalDeadlineDays <= 0) return 0;
    if (progressDays > currentTotalDeadlineDays) return 100;
    return Math.round((progressDays / currentTotalDeadlineDays) * 100);
  }, [progressDays, currentTotalDeadlineDays]);

  return (
    <Box
      sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}
    >
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', minWidth: 0 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ minWidth: 'fit-content' }}
        >
          {t('Etapa atual')}:
        </Typography>
        <EllipsisTooltip title={stageName} />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" color="text.secondary">
          {t('Prazo etapa atual')}:
        </Typography>
        <Typography variant="caption" color="text.primary">
          {currentDeadlineAt}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', gap: 1, gridColumn: 'span 2' }}>
        <Typography variant="caption" color="text.secondary">
          {t('Motivo atual')}:
        </Typography>
        {isMobile ? (
          <ClickAwayListener
            onClickAway={() => {
              if (openTooltipCurrentReason) setOpenTooltipCurrentReason(false);
            }}
          >
            <Tooltip
              title={module?.current_reason || '-'}
              placement="bottom"
              slotProps={{
                tooltip: {
                  sx: {
                    maxWidth: '90vw',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                  },
                },
              }}
              leaveTouchDelay={3000}
              enterTouchDelay={0}
              disableFocusListener
              disableHoverListener
              disableTouchListener
              open={openTooltipCurrentReason}
              onClose={() => setOpenTooltipCurrentReason(false)}
            >
              <Typography
                variant="caption"
                component="span"
                color="text.primary"
                onClick={toggleMobileReasonTooltip}
                sx={{
                  maxWidth: 'calc(100% - 100px)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  cursor: 'pointer',
                  display: 'inline-block',
                }}
              >
                {module?.current_reason || '-'}
              </Typography>
            </Tooltip>
          </ClickAwayListener>
        ) : (
          <Tooltip
            title={module?.current_reason || '-'}
            placement="bottom-start"
            slotProps={{
              tooltip: {
                sx: {
                  maxWidth: 800,
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                },
              },
            }}
            leaveTouchDelay={3000}
            enterTouchDelay={0}
          >
            <Typography
              variant="caption"
              component="span"
              color="text.primary"
              sx={{
                maxWidth: 'calc(100% - 100px)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                cursor: 'pointer',
                display: 'inline-block',
              }}
            >
              {module?.current_reason || '-'}
            </Typography>
          </Tooltip>
        )}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        <Typography variant="caption" color="text.secondary">
          {t('Progresso em %')}
        </Typography>

        <CustomProgressBar
          value={progressPercent}
          backgroundColor="#99E699"
          text={`${progressPercent}%`}
        />
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.25 }}>
        <Typography variant="caption" color="text.secondary">
          {t('Progresso em dias')}
        </Typography>

        <CustomProgressBar
          value={normalizedProgressDays}
          backgroundColor={
            progressDays > currentTotalDeadlineDays ? '#F2D3D4' : '#D7E6F2'
          }
          text={`${progressDays}/${module?.current_deadline_days || '0'} dias`}
        />
      </Box>
    </Box>
  );
};

interface ICustomProgressBarProps {
  value: number;
  backgroundColor?: string;
  text: string;
  max?: number;
}

const CustomProgressBar = (props: ICustomProgressBarProps) => {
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

export default WorkflowStageInfo;
