'use client';

import { memo, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSearchParams } from 'next/navigation';

import ModulesFormSkeleton from '@/components/Module/Form/Skeleton';
import {
  AttachmentsTab,
  BaseDataTab,
  CreditAnalysisTab,
  DocumentsTab,
  DynamicAnalysisTab,
  EvolutionTab,
  PropertyDataTab,
} from '@/components/Module/Form/Tabs';
import AccountabilityTab from '@/components/Module/Form/Tabs/Accountability';
import ContractValuesTab from '@/components/Module/Form/Tabs/ContractValues';
import { useModuleDynamicTabs } from '@/contexts/Module/ModuleDynamicTabs';
import {
  fileManagementTabs,
  MandatoryTabs,
  SubmittedModule,
  useModulesForm,
} from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { DynamicFieldTab } from '@/types/api/dynamicFieldTabs';
import { IModule } from '@/types/api/module';
import { handleErrorAsync } from '@/utils/handlers';
import { formatModuleNumber } from '@/utils/module';
import { Box, Button, Tab, Tabs, Tooltip } from '@mui/material';

type MandatoryTabValue = (typeof MandatoryTabs)[keyof typeof MandatoryTabs];

interface IModulesFormProps {
  loadingModule?: boolean;
}

const ModulesForm = (props: IModulesFormProps) => {
  const { t } = useTranslation();
  const { loadingModule = false } = props;
  const { module, isSubmitting, onSubmit, moduleType, updateModule } =
    useModulesForm();
  const { isLoadingTabs, dynamicTabs } = useModuleDynamicTabs();
  const searchParams = useSearchParams();
  const analysisId = searchParams.get('id');

  const [currentTab, setCurrentTab] = useState<string>(MandatoryTabs.Data);
  const [isLoadingMigrate, setIsLoadingMigrate] = useState(false);
  const isLoading = isLoadingTabs || loadingModule;

  const handleSubmit = async () => await onSubmit();

  const handleMigrateToContract = async () => {
    setIsLoadingMigrate(true);
    const [contract, error] = await handleErrorAsync(async () => {
      const { data } = await api.post<IModule>(
        `/api/analysis/${analysisId}/migrate/`,
      );
      return data;
    });

    if (error) {
      Toast('error', error.message);
      setIsLoadingMigrate(false);
      return;
    }

    updateModule((prev) => ({
      ...prev,
      contract: {
        id: contract.id,
        created_at: contract.created_at,
        number: contract.number,
        updated_at: contract.updated_at,
      },
      was_migrated_at: contract.created_at,
      was_migrated_by: contract.creator,
    }));
    Toast('success', t('Análise migrada com sucesso!'));
    setIsLoadingMigrate(false);
  };

  const combinedTabs = useMemo(
    () => dynamicTabs.map(({ name }) => name),
    [dynamicTabs],
  );

  const disabledInCreation = [...fileManagementTabs, MandatoryTabs.Evolution];

  const isMigratedAnalysis =
    module &&
    moduleType === 'analysis' &&
    'contract' in module &&
    module.contract?.id;

  const disableMigrateButton = Boolean(
    isLoadingMigrate || !module?.id || isMigratedAnalysis,
  );

  return (
    <Box
      width="100%"
      height="100%"
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
    >
      {isLoading && <ModulesFormSkeleton />}

      {!isLoading && dynamicTabs && (
        <>
          <Tabs
            textColor="inherit"
            variant="scrollable"
            TabIndicatorProps={{ sx: { backgroundColor: 'primary.light' } }}
            value={currentTab}
            onChange={(_, newValue) => setCurrentTab(newValue)}
          >
            {combinedTabs.map((tabName) => (
              <Tab
                key={tabName}
                value={tabName}
                label={tabName}
                sx={{ textTransform: 'none' }}
                disabled={!module?.id && disabledInCreation.includes(tabName)}
              />
            ))}
          </Tabs>

          <Box
            width="100%"
            flexGrow={1}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
          >
            <TabContent tabName={currentTab} dynamicTabs={dynamicTabs} />

            {!disabledInCreation.includes(currentTab) &&
              currentTab !== MandatoryTabs.Accountability && (
                <Box
                  sx={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    flexDirection: { xs: 'column', sm: 'row' },
                    alignItems: 'center',
                    gap: 2,
                    width: '100%',
                    my: 2,
                  }}
                >
                  {moduleType === 'analysis' && (
                    <Tooltip
                      title={
                        isMigratedAnalysis &&
                        t(
                          'Esta análise já foi migrada para o contrato {{number}}.',
                          {
                            number: formatModuleNumber(module.contract?.number),
                          },
                        )
                      }
                      placement="top-start"
                      enterTouchDelay={0}
                      leaveTouchDelay={2000}
                    >
                      <Box sx={{ minWidth: { xs: '100%', sm: 180 } }}>
                        <Button
                          variant="outlined"
                          onClick={handleMigrateToContract}
                          loading={isLoadingMigrate}
                          disabled={disableMigrateButton}
                          fullWidth
                        >
                          {t('Migrar para contrato')}
                        </Button>
                      </Box>
                    </Tooltip>
                  )}

                  <Button
                    onClick={handleSubmit}
                    loading={isSubmitting}
                    disabled={isSubmitting}
                    variant="contained"
                    sx={{ minWidth: { xs: '100%', sm: 140 } }}
                  >
                    {t('Salvar')}
                  </Button>
                </Box>
              )}
          </Box>
        </>
      )}
    </Box>
  );
};

interface ITabContentProps {
  tabName: string;
  dynamicTabs: DynamicFieldTab[];
}

const TabContent = memo(({ tabName, dynamicTabs }: ITabContentProps) => {
  const selectedTab = dynamicTabs.find((tab) => tab.name === tabName);

  const mandatoryTabContentMapping = {
    [MandatoryTabs.Data]: selectedTab && (
      <BaseDataTab dynamicTab={selectedTab} />
    ),
    [MandatoryTabs.PropertyData]: selectedTab && (
      <PropertyDataTab dynamicTab={selectedTab} />
    ),
    [MandatoryTabs.CreditAnalysis]: selectedTab && (
      <CreditAnalysisTab dynamicTab={selectedTab} />
    ),
    [MandatoryTabs.Documents]: selectedTab && (
      <DocumentsTab dynamicTab={selectedTab} />
    ),
    [MandatoryTabs.Evolution]: <EvolutionTab />,
    [MandatoryTabs.Accountability]: <AccountabilityTab />,
    [MandatoryTabs.ContractValues]: selectedTab && (
      <ContractValuesTab dynamicTab={selectedTab} />
    ),
    [MandatoryTabs.Attachments]: <AttachmentsTab />,
  };

  return (
    mandatoryTabContentMapping[tabName as MandatoryTabValue] ||
    (selectedTab && <DynamicAnalysisTab dynamicTab={selectedTab} />)
  );
});
TabContent.displayName = 'TabContent';

export default ModulesForm;
export type { SubmittedModule };
