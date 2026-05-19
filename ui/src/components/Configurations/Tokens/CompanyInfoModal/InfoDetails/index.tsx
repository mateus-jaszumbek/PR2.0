'use client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import CompanyRegistrationData from '@/components/Configurations/Tokens/CompanyInfoModal/InfoDetails/CompanyRegistrationData';
import PlanSubscriptionLogs from '@/components/Configurations/Tokens/CompanyInfoModal/InfoDetails/PlanSubscriptionLogs';
import { Box, Skeleton, Tab, TabProps, Tabs, TabsProps } from '@mui/material';

enum DetailsTabs {
  RegistrationData = 0,
  PlanSubscriptionHistory,
}
interface ICompanyInfoDetailsProps {
  companyId: number;
}

const CompanyInfoDetails = ({ companyId }: ICompanyInfoDetailsProps) => {
  const { t } = useTranslation();
  const [currentTab, setCurrentTab] = useState(DetailsTabs.RegistrationData);

  const handleChangeTab = (_: React.SyntheticEvent, tab: DetailsTabs) => {
    setCurrentTab(tab);
  };

  const tabs = {
    [DetailsTabs.RegistrationData]: (
      <CompanyRegistrationData companyId={companyId} />
    ),
    [DetailsTabs.PlanSubscriptionHistory]: (
      <PlanSubscriptionLogs companyId={companyId} />
    ),
  };

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}
    >
      <CustomTabs value={currentTab} onChange={handleChangeTab}>
        <CustomTab label={t('Dados cadastrais')} />
        <CustomTab label={t('Histórico')} />
      </CustomTabs>

      <Box sx={{ my: 2, flex: 1 }}>{tabs[currentTab]}</Box>
    </Box>
  );
};

function CustomTab({ sx, ...props }: TabProps) {
  return <Tab {...props} sx={{ ...sx, textTransform: 'none' }} />;
}

function CustomTabs(props: TabsProps) {
  return (
    <Tabs
      {...props}
      textColor="inherit"
      variant="fullWidth"
      TabIndicatorProps={{ sx: { backgroundColor: 'primary.light' } }}
    />
  );
}

export function CustomSkeleton() {
  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2, height: '100%' }}
    >
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 3.5 }} />
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 3.5 }} />
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 3.5 }} />
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 3.5 }} />
    </Box>
  );
}

export default CompanyInfoDetails;
