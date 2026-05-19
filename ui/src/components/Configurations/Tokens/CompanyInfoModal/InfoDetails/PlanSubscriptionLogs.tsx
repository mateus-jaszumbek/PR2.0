'use client';

import { useTranslation } from 'react-i18next';

import { CustomSkeleton } from '@/components/Configurations/Tokens/CompanyInfoModal/InfoDetails/';
import InfiniteScroll from '@/components/InfiniteScroll';
import { useAuth } from '@/contexts/AuthContext';
import { useRegisteredCompanyPlanSubscriptionLogs } from '@/contexts/RegisteredCompanyDetails';
import {
  IPlanSubscriptionLog,
  PlanSubscriptionActionFlag,
} from '@/types/api/plans';
import { HistoryOutlined } from '@mui/icons-material';
import {
  Timeline,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineItem,
  timelineItemClasses,
  TimelineSeparator,
} from '@mui/lab';
import { Box, Typography } from '@mui/material';

interface ICustomTimelineItemProps {
  subscriptionLog: IPlanSubscriptionLog;
}

interface IPlanSubscriptionLogsProps {
  companyId: number;
}

const PlanSubscriptionLogs = ({ companyId }: IPlanSubscriptionLogsProps) => {
  const { t } = useTranslation();
  const { planSubscriptionsLogs, loadMoreLogs, loading } =
    useRegisteredCompanyPlanSubscriptionLogs(companyId);

  const isFirst = (index: number) => {
    return index === 0;
  };

  const isLast = (index: number) => {
    return index === planSubscriptionsLogs!.results.length - 1;
  };

  return (
    <>
      {loading && <CustomSkeleton />}
      {!loading && !planSubscriptionsLogs?.results.length && (
        <Typography variant="body2" color="text.secondary" align="center">
          {t('Não há dados para exibir')}
        </Typography>
      )}

      <InfiniteScroll
        onFetch={loadMoreLogs}
        component={Timeline}
        sx={{
          [`& .${timelineItemClasses.root}:before`]: { flex: 0, padding: 0 },
          alignItems: 'flex-start',
          p: 0,
        }}
      >
        {planSubscriptionsLogs?.results.map((subscriptionLog, index) => (
          <TimelineItem key={subscriptionLog.id} sx={{ gap: 0, width: '100%' }}>
            <TimelineSeparator sx={[{ mr: 2 }, isFirst(index) && { pt: 1.5 }]}>
              {!isFirst(index) && (
                <TimelineConnector
                  sx={{ backgroundColor: '#D9D9D9', mt: '-12px' }}
                />
              )}

              <CustomTimeLineDot />

              <TimelineConnector
                sx={[
                  { backgroundColor: '#D9D9D9' },
                  isLast(index) && { backgroundColor: 'transparent' },
                ]}
              />
            </TimelineSeparator>

            <CustomTimelineContent subscriptionLog={subscriptionLog} />
          </TimelineItem>
        ))}
      </InfiniteScroll>
    </>
  );
};

function CustomTimeLineDot() {
  return (
    <TimelineDot
      sx={{
        m: 0,
        my: '2px',
        p: '15px',
        backgroundColor: 'background.paper',
        border: '1px solid #0000001A',
        color: 'text.secondary',
      }}
    >
      <HistoryOutlined sx={{ fontSize: '16px' }} />
    </TimelineDot>
  );
}

function CustomTimelineContent({ subscriptionLog }: ICustomTimelineItemProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString(user?.language_preference, {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  const actionLabel: Record<PlanSubscriptionActionFlag, string> = {
    [PlanSubscriptionActionFlag.ACTIVATED]: t('Ativado'),
    [PlanSubscriptionActionFlag.FINISHED]: t('Encerrado'),
    [PlanSubscriptionActionFlag.SUSPENDED]: t('Suspenso'),
    [PlanSubscriptionActionFlag.SCHEDULED_SUSPEND]: t('Suspensão agendada'),
    [PlanSubscriptionActionFlag.UPDATED]: t('Atualizado'),
  };

  return (
    <TimelineContent
      component={Box}
      sx={{
        border: '1px solid #00000033',
        backgroundColor: 'background.default',
        borderRadius: 3,
        my: 1.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      <Typography variant="body1" sx={{ fontWeight: 500 }}>
        {subscriptionLog.subscription.plan.name} -{' '}
        {actionLabel[subscriptionLog.action_flag] || ''}
      </Typography>

      {subscriptionLog.observations && (
        <Typography variant="caption">
          {t('Motivo')}: {subscriptionLog.observations}
        </Typography>
      )}

      <Typography variant="caption" color="textSecondary">
        {formatDate(subscriptionLog.action_time)} - {subscriptionLog.user.name}
      </Typography>
    </TimelineContent>
  );
}

export default PlanSubscriptionLogs;
