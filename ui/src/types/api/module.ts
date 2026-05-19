import {
  DynamicFieldWithType,
  ISimpleDynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';

export enum ModuleLogType {
  Evolution = 'evolution',
  Note = 'note',
}

export enum ModuleType {
  Analysis = 'analysis',
  Contracts = 'contracts',
}

export interface IAnalysisMigration {
  created_at: string;
  id: number;
  number: string;
  updated_at: string;
  was_migrated_at: string;
  was_migrated_by: string;
}

export interface IContractMigration {
  id: number;
  number: string;
  created_at: string;
  updated_at: string;
}

export type IModule = {
  id: number;
  key: string;
  number: string;
  dynamic_values: Array<IModuleDynamicFieldValue>;
  documents: Array<IModuleDocument>;
  customers: Array<IModuleCustomer>;
  responsible_users: Array<IModuleResponsibleUser>;
  company_partners: Array<IModuleCompanyPartner>;
  required_dynamic_fields: Array<ISimpleDynamicFieldOption>;
  unrequired_dynamic_fields: Array<ISimpleDynamicFieldOption>;
  creator: string;
  created_at: string;
  updated_at: string;
  current_group: WorkflowGroup | null;
  current_stage: WorkflowStage | null;
  current_progress_percent: string | null;
  current_deadline_days: string | null;
  current_time_elapsed_days: number | null;
  current_deadline_at: string | null;
  current_reason: string | null;
} & (
  | { analysis: IAnalysisMigration } // Applicable only to contract modules
  | {
      contract: IContractMigration;
      was_migrated_at: string;
      was_migrated_by: string;
    } // Applicable only to analysis modules
);

export interface IModuleDynamicFieldValue {
  id: number;
  field: number | IModuleDynamicField;
  value: string | null;
}

export interface IModuleDynamicField {
  id: number;
  name: string;
  description: string | null;
  type: string;
  is_required: boolean;
  position: number;
  module: string;
  select_options: Array<string> | null;
  default_value: string | null;
}

export interface IModuleDocument {
  id: number;
  file: string;
  dynamic_field: DynamicFieldWithType;
  issued_at: string | null;
  expires_at: string | null;
  creator: number;
  created_at: string;
  updated_at: string;
}

export interface IModuleAttachment {
  id: number;
  name: string;
  file: string;
  module: number;
  created_at: string;
  updated_at: string;
}

export interface IModuleCustomer {
  id: number;
  cpf: string;
  name: string;
  documents: Array<IModuleDocument>;
}

export interface IModuleResponsibleUser {
  id: number;
  name: string;
  phone: string | null;
  email: string;
}

export interface IModuleCompanyPartner {
  id: number;
  name: string;
  responsible_contacts: Array<IModuleCompanyPartnerContact>;
}

export interface IModuleCompanyPartnerContact {
  id: number;
  name: string;
}

export interface ISimpleModuleLog {
  id: number;
  from_stage: WorkflowStage | null;
  to_stage: WorkflowStage | null;
  reason: string;
  note: string;
  type: ModuleLogType;
  deadline_at: string | null;
  created_at: string;
  updated_at: string;
  creator: { id: number; name: string; avatar: string | null };
}

export interface IBaseModuleLog extends ISimpleModuleLog {
  previous_log: ISimpleModuleLog | null;
}

export type IModuleLog = IBaseModuleLog & { [key in ModuleType]: number };
