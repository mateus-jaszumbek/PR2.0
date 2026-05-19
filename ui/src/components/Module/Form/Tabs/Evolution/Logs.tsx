'use client';

import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import EllipsisTooltip from '@/components/EllipsisTooltip';
import { IOSSwitch } from '@/components/IOSSwitch';
import { useAuth } from '@/contexts/AuthContext';
import { IModuleLog, ModuleLogType } from '@/types/api/module';
import { formatShortDate } from '@/utils';
import {
  DateRangeOutlined,
  ExpandMore,
  KeyboardBackspace,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Avatar,
  Box,
  BoxProps,
  Divider,
  FormControlLabel,
  Skeleton,
  Typography,
  TypographyOwnProps,
} from '@mui/material';

interface IModuleEvolutionLogsProps {
  logs: IModuleLog[];
  isFetching: boolean;
  onFilterChange?: (filter: ModuleLogType | null) => void;
}

const ModuleEvolutionLogs = (props: IModuleEvolutionLogsProps) => {
  const { logs, isFetching, onFilterChange } = props;
  const { t } = useTranslation();

  const [activeFilter, setActiveFilter] = useState<ModuleLogType | null>(null);

  const handleChangeFilter = (filter: ModuleLogType | null) => {
    setActiveFilter(filter);
    onFilterChange?.(filter);
  };

  return (
    <Accordion
      disableGutters
      elevation={0}
      sx={{ '&:before': { display: 'none' } }}
      defaultExpanded
    >
      <AccordionSummary
        expandIcon={<ExpandMore color="primary" />}
        sx={{
          flexDirection: 'row-reverse',
          p: 0,
          '.MuiAccordionSummary-content': {
            justifyContent: 'space-between',
            m: '0',
            alignItems: 'center',
          },
        }}
      >
        <Typography color="primary" variant="subtitle2">
          {t('Histórico de evoluções')}
        </Typography>
      </AccordionSummary>

      <AccordionDetails
        sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
            py: 2,
          }}
        >
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'flex-start',
              gap: 3,
              px: 2,
            }}
          >
            <FormControlLabel
              control={<IOSSwitch checked={activeFilter === null} />}
              onChange={() => handleChangeFilter(null)}
              label={t('Todos')}
              sx={{ mr: 2 }}
              slotProps={{
                typography: {
                  variant: 'body2',
                  sx: { ml: 1, wordBreak: 'keep-all' },
                },
              }}
            />
            <FormControlLabel
              control={
                <IOSSwitch checked={activeFilter === ModuleLogType.Note} />
              }
              onChange={() => handleChangeFilter(ModuleLogType.Note)}
              label={t('Anotações')}
              sx={{ mr: 2 }}
              slotProps={{
                typography: {
                  variant: 'body2',
                  sx: { ml: 1, wordBreak: 'keep-all' },
                },
              }}
            />
            <FormControlLabel
              control={
                <IOSSwitch checked={activeFilter === ModuleLogType.Evolution} />
              }
              onChange={() => handleChangeFilter(ModuleLogType.Evolution)}
              label={t('Evoluções')}
              sx={{ mr: 2 }}
              slotProps={{
                typography: {
                  variant: 'body2',
                  sx: { ml: 1, wordBreak: 'keep-all' },
                },
              }}
            />
          </Box>

          <Divider />
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
          {!isFetching && (
            <>
              {logs.length === 0 && (
                <Typography variant="body2" color="textSecondary">
                  {t('Nenhum histórico foi encontrado.')}
                </Typography>
              )}

              {logs.map((log) => (
                <ModuleLog key={log.id} log={log} />
              ))}
            </>
          )}

          {isFetching && <LogsSkeleton />}
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

const LogsSkeleton = () => {
  const skeletons = Array.from({ length: 1 }, (_, index) => (
    <Box
      key={index}
      sx={{
        display: 'grid',
        gap: 1.5,
        gridTemplateColumns: '32px 197px 197px',
      }}
    >
      <Skeleton
        variant="circular"
        width={32}
        height={32}
        sx={{ alignSelf: 'flex-start' }}
      />

      <Skeleton variant="text" width="100%" height={20} />
      <Skeleton variant="text" width="100%" height={20} />

      {index % 2 === 0 ? (
        <>
          <Skeleton
            variant="rectangular"
            width="100%"
            height={60}
            sx={{ gridColumn: { xs: '1 / span 2', md: '2 / span 1' } }}
          />
          <Skeleton
            variant="rectangular"
            width="100%"
            height={60}
            sx={{ gridColumn: { xs: '2 / span 1', md: '3 / span 1' } }}
          />
        </>
      ) : (
        <Skeleton
          variant="rectangular"
          width="100%"
          height={60}
          sx={{ gridColumn: '1 / span 3' }}
        />
      )}
    </Box>
  ));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      {skeletons}
    </Box>
  );
};

const ModuleLog = ({ log }: { log: IModuleLog }) => {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}
    >
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
        <Avatar
          alt={log.creator.name}
          sx={{ width: 32, height: 32 }}
          src={log.creator.avatar || undefined}
        />

        <LogHeader
          created_at={log.created_at}
          name={log.creator.name}
          logType={log.type}
        />
      </Box>

      <LogContent log={log} />
    </Box>
  );
};

interface ILogHeaderProps {
  name: string;
  logType: ModuleLogType;
  created_at: string;
}

const LogHeader = ({ created_at, name, logType }: ILogHeaderProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const text = {
    [ModuleLogType.Evolution]: (
      <>
        {t('alterou a')} <BoldTypography>{t('evolução')}</BoldTypography>
      </>
    ),
    [ModuleLogType.Note]: (
      <>
        {t('inseriu uma')} <BoldTypography>{t('anotação')}</BoldTypography>
      </>
    ),
  };

  const formattedDate = new Date(created_at).toLocaleDateString(
    user?.language_preference || 'pt-BR',
    { day: 'numeric', month: 'long', year: 'numeric' },
  );

  return (
    <Box
      sx={{
        display: 'flex',
        gap: { xs: 0.5, md: 2 },
        alignItems: { xs: 'flex-start', md: 'center' },
        flexDirection: { xs: 'column', md: 'row' },
      }}
    >
      <Typography variant="body2" color="textSecondary">
        <BoldTypography>{name}</BoldTypography> {text[logType]}
      </Typography>

      <Box
        sx={{
          display: 'flex',
          gap: 1,
          ml: { xs: 0, md: 3.5 },
          color: 'text.secondary',
        }}
      >
        <DateRangeOutlined fontSize="small" />
        <Typography variant="body2">{formattedDate}</Typography>
      </Box>
    </Box>
  );
};

const LogContent = ({ log }: { log: IModuleLog }) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const { language_preference } = user ?? {};

  const formatDate = useCallback(
    (d: string | null) => {
      if (!d) return '-';
      return formatShortDate(d, language_preference);
    },
    [language_preference],
  );

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={1}
      sx={{ ml: { xs: 0, md: '36px' }, mb: 1 }}
    >
      {log.type === ModuleLogType.Evolution && (
        <Box sx={{ display: 'flex', gap: 1 }}>
          {log.from_stage && log.previous_log && (
            <>
              <ContentContainer sx={{ width: 'min(197px, 100%)' }}>
                <EllipsisTooltip
                  title={`${log.from_stage.position} - ${log.from_stage.name}`}
                />
                <Typography variant="body2" color="textSecondary">
                  {t('Prazo da etapa')}
                </Typography>
                <Typography variant="body2">
                  {formatDate(log.previous_log.deadline_at)}
                </Typography>
              </ContentContainer>

              <KeyboardBackspace
                sx={{ transform: 'rotate(180deg)', alignSelf: 'center' }}
                fontSize="small"
              />
            </>
          )}

          {log.to_stage && (
            <ContentContainer sx={{ width: 'min(197px, 100%)' }}>
              <EllipsisTooltip
                title={`${log.to_stage.position} - ${log.to_stage.name}`}
                sxTypography={{ fontWeight: 500 }}
              />
              <Typography variant="body2" color="textSecondary">
                {t('Prazo da etapa')}
              </Typography>
              <Typography variant="body2">
                {formatDate(log.deadline_at)}
              </Typography>
            </ContentContainer>
          )}
        </Box>
      )}

      {log.type === ModuleLogType.Note && (
        <ContentContainer>
          <Typography variant="body2">{log.note}</Typography>
        </ContentContainer>
      )}
    </Box>
  );
};

const BoldTypography = (props: React.PropsWithChildren<TypographyOwnProps>) => {
  return (
    <Typography
      component="span"
      variant="body2"
      color="textPrimary"
      fontWeight={500}
      {...props}
    />
  );
};

const ContentContainer = ({ sx, ...props }: BoxProps) => {
  return (
    <Box
      sx={{
        p: 2,
        backgroundColor: '#F2F2F2',
        borderRadius: 3,
        width: 'min(433px, 100%)',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.2,
        ...sx,
      }}
      {...props}
    />
  );
};

export default ModuleEvolutionLogs;
