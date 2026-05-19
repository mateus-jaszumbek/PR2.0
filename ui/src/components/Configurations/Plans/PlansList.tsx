'use client';

import { useTranslation } from 'react-i18next';

import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import InformationRows from '@/components/InformationRows';
import { t } from '@/i18n';
import { IPlan } from '@/types/api/plans';
import { Box, Link, Typography, useMediaQuery } from '@mui/material';

type ResourceQuota = { count: number; isLimited: boolean };

type PlanRow = {
  id: number;
  name: string;
  user: ResourceQuota;
  contract: ResourceQuota;
  storage: ResourceQuota;
  email: ResourceQuota;
  whatsapp: ResourceQuota;
};

interface IProps {
  plans: Array<IPlan> | null;
  onChoose: (id: number) => void;
}

const PlansList = ({ plans, onChoose }: IProps) => {
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const hasAnyPlan = plans && plans.length > 0;

  const parsedPlans: Array<PlanRow> = (plans || []).map((p) => ({
    id: p.id,
    name: p.name,
    user: { count: p.user_quota_count, isLimited: p.is_user_quota_limited },
    contract: {
      count: p.contract_quota_count,
      isLimited: p.is_contract_quota_limited,
    },
    storage: {
      count: p.storage_usage_quota_megabytes,
      isLimited: p.is_storage_usage_quota_limited,
    },
    email: {
      count: p.email_sending_quota_count,
      isLimited: p.is_email_sending_quota_limited,
    },
    whatsapp: {
      count: p.whatsapp_sending_quota_count,
      isLimited: p.is_whatsapp_sending_quota_limited,
    },
  }));

  return (
    <Box sx={{ flexGrow: 1 }}>
      {!hasAnyPlan && (
        <Typography variant="body2" color="textSecondary">
          {t('Nenhum plano encontrado.')}
        </Typography>
      )}

      {hasAnyPlan && (
        <>
          {mdUp && <PlansGrid plans={parsedPlans} onChoose={onChoose} />}

          {!mdUp && (
            <Box display="flex" flexDirection="column" gap={2}>
              {parsedPlans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  onClick={() => onChoose(plan.id)}
                />
              ))}
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

type PlansGridProps = { plans: PlanRow[]; onChoose: (id: number) => void };
function PlansGrid({ plans, onChoose }: PlansGridProps) {
  const { t } = useTranslation();

  const cell = { sx: { py: 1.25 } };

  const settings: ColumnSettings<PlanRow> = {
    name: {
      label: t('Plano'),
      customRender: (name) => <Link color="infoLight.main">{name}</Link>,
    },
    user: { label: t('Usuários'), cell, customRender: makeQuotaRender() },
    contract: { label: t('Contratos'), customRender: makeQuotaRender('/mês') },
    storage: { label: t('Espaço em GB'), customRender: makeQuotaRender(' GB') },
    email: { label: t('E-mail'), customRender: makeQuotaRender('/mês') },
    whatsapp: { label: 'WhatsApp', customRender: makeQuotaRender('/mês') },
  };

  return (
    <CustomDataGrid
      data={plans}
      columnsSettings={settings}
      onClickRow={({ id }) => onChoose(Number(id))}
    />
  );
}

type PlanCardProps = { plan: PlanRow; onClick: () => void };
function PlanCard({ plan, onClick }: PlanCardProps) {
  const { t } = useTranslation();

  const ellipsisStyle = {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  const rows = [
    { label: t('Usuários'), value: makeQuotaRender()(plan.user) },
    { label: t('Contratos'), value: makeQuotaRender('/mês')(plan.contract) },
    { label: t('Espaço em GB'), value: makeQuotaRender(' GB')(plan.storage) },
    { label: t('E-mail'), value: makeQuotaRender('/mês')(plan.email) },
    { label: 'WhatsApp', value: makeQuotaRender('/mês')(plan.whatsapp) },
  ];

  return (
    <Box
      onClick={onClick}
      sx={{
        border: '1px solid #0000001A',
        p: 2,
        borderRadius: 3,
        width: '100%',
        cursor: 'pointer',
      }}
    >
      <Typography color="primary" fontWeight={600} sx={ellipsisStyle}>
        {plan.name}
      </Typography>

      <InformationRows sx={{ mt: 2, gap: 1 }} rows={rows} />
    </Box>
  );
}

function makeQuotaRender(suffix?: string) {
  return ({ count, isLimited }: ResourceQuota) => {
    if (!isLimited) return t('Ilimitado');
    if (isLimited && count === 0) return t('Não incluso');
    if (suffix) return `${count}${suffix}`;
    return count;
  };
}

export default PlansList;
