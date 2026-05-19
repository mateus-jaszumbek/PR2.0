'use client';

import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import { ITabProps } from '@/components/Module/Form/Tabs';
import ModuleCompanyPartners from '@/components/Module/Form/Tabs/BaseData/CompanyPartner';
import LocationInputs from '@/components/Module/Form/Tabs/BaseData/LocationInputs';
import Proponents from '@/components/Module/Form/Tabs/BaseData/Proponents';
import ModuleResponsibleUsers from '@/components/Module/Form/Tabs/BaseData/ResponsibleUsers';
import { useAuth } from '@/contexts/AuthContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { formatShortDate } from '@/utils';
import { ROUTES } from '@/utils/constants';
import { formatModuleNumber } from '@/utils/module';
import { Box, Link, Typography } from '@mui/material';

const BaseDataTab = ({ dynamicTab }: ITabProps) => {
  return (
    <Box
      width="100%"
      height="100%"
      sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
    >
      <ModuleMetadata />
      <LocationInputs dynamicTab={dynamicTab} />
      <Proponents />
      <ModuleResponsibleUsers />
      <ModuleCompanyPartners />
    </Box>
  );
};

function ModuleMetadata() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { module, moduleType } = useModulesForm();

  const formatDate = (date: string) => {
    return formatShortDate(date, user?.language_preference);
  };

  return (
    <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap', rowGap: 1 }}>
      <ModuleDataRow
        title={moduleType === 'analysis' ? t('Análise') : t('Contrato')}
        value={formatModuleNumber(module?.number) || '-'}
      />

      {module &&
        moduleType === 'analysis' &&
        'contract' in module &&
        !!module.contract?.id && (
          <>
            <ModuleDataRow
              title={t('Contrato')}
              value={
                <Link
                  component={NextLink}
                  variant="caption"
                  href={`${ROUTES.contracts.edit}/?id=${module.contract?.id}`}
                >
                  {formatModuleNumber(module.contract?.number) || '-'}
                </Link>
              }
            />

            <ModuleDataRow
              title={t('Migrado por')}
              value={module.was_migrated_by}
            />

            <ModuleDataRow
              title={t('Migrado em')}
              value={formatDate(module.was_migrated_at ?? '')}
            />
          </>
        )}

      {module &&
        moduleType === 'contracts' &&
        'analysis' in module &&
        !!module.analysis?.id && (
          <ModuleDataRow
            title={t('Análise')}
            value={
              <Link
                component={NextLink}
                variant="caption"
                href={`${ROUTES.analysis.edit}/?id=${module.analysis?.id}`}
              >
                {formatModuleNumber(module.analysis?.number) || '-'}
              </Link>
            }
          />
        )}

      <ModuleDataRow
        title={t('Cadastro')}
        value={formatDate(module?.created_at || new Date().toISOString())}
      />

      <ModuleDataRow
        title={t('Criador')}
        value={module?.creator ?? user?.name}
      />

      <ModuleDataRow
        title={t('Progresso')}
        value={`${module?.current_progress_percent ?? 0}%`}
      />
    </Box>
  );
}

type ModuleDataRowProps = { title: string; value: ReactNode };

function ModuleDataRow({ title, value }: ModuleDataRowProps) {
  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Typography variant="caption" color="text.secondary">
        {title}:
      </Typography>

      {['string', 'number'].includes(typeof value) ? (
        <Typography variant="caption" color="text.primary">
          {value}
        </Typography>
      ) : (
        value
      )}
    </Box>
  );
}

export default BaseDataTab;
