import { DynamicFieldTab } from '@/types/api/dynamicFieldTabs';

import AttachmentsTab from './Attachments';
import BaseDataTab from './BaseData';
import CreditAnalysisTab from './CreditModule';
import DocumentsTab from './Documents';
import DynamicAnalysisTab from './Dynamic';
import EvolutionTab from './Evolution';
import PropertyDataTab from './PropertyData';

interface ITabProps {
  dynamicTab: DynamicFieldTab;
}

export {
  BaseDataTab,
  PropertyDataTab,
  CreditAnalysisTab,
  DocumentsTab,
  EvolutionTab,
  AttachmentsTab,
  DynamicAnalysisTab,
};
export type { ITabProps };
