import {
  IAnalysisMigration,
  IModule,
  IModuleCustomer,
  IModuleDocument,
  IModuleDynamicFieldValue,
  IModuleResponsibleUser,
} from '@/types/api/module';
import {
  MOCK_DYNAMIC_FIELD_WITH_TYPE,
  MOCK_SIMPLE_DYNAMIC_FIELD_OPTION,
} from '@/utils/testUtils/__mocks__/dynamicField';
import {
  MOCK_WORKFLOW_GROUP,
  MOCK_WORKFLOW_STAGE,
} from '@/utils/testUtils/__mocks__/mockWorkflow';

const MOCK_MODULE_DOCUMENT: IModuleDocument = {
  created_at: '2021-01-02T00:00:00Z',
  creator: 1,
  dynamic_field: MOCK_DYNAMIC_FIELD_WITH_TYPE,
  expires_at: '2022-01-02T00:00:00Z',
  file: '',
  id: 1,
  issued_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
};

export const MOCK_MODULE_CUSTOMER: IModuleCustomer = {
  cpf: '123.456.789-00',
  documents: [MOCK_MODULE_DOCUMENT],
  id: 1,
  name: 'Module customer mock',
};

const MOCK_MODULE_DYNAMIC_FIELD_VALUE: IModuleDynamicFieldValue = {
  field: 1,
  id: 1,
  value: 'field value',
};

const MOCK_MODULE_RESPONSIBLE_USER: IModuleResponsibleUser = {
  email: 'user@mail.com',
  id: 1,
  name: 'Responsible user name',
  phone: '+5511912345678',
};

const MOCK_MODULE_ANALYSIS_MIGRATION: IAnalysisMigration = {
  created_at: '2021-01-02T00:00:00Z',
  id: 1,
  number: '1',
  updated_at: '2021-01-02T00:00:00Z',
  was_migrated_at: '2021-01-02T00:00:00Z',
  was_migrated_by: 'Migrator name',
};

export const MOCK_MODULE: IModule = {
  company_partners: [],
  created_at: '2021-01-02T00:00:00Z',
  creator: 'Creator name',
  current_deadline_at: null,
  current_deadline_days: null,
  current_group: MOCK_WORKFLOW_GROUP,
  current_progress_percent: null,
  current_reason: null,
  current_stage: MOCK_WORKFLOW_STAGE,
  current_time_elapsed_days: null,
  customers: [MOCK_MODULE_CUSTOMER],
  documents: [MOCK_MODULE_DOCUMENT],
  dynamic_values: [MOCK_MODULE_DYNAMIC_FIELD_VALUE],
  id: 1,
  key: 'mocked-random-key',
  number: '1',
  required_dynamic_fields: [MOCK_SIMPLE_DYNAMIC_FIELD_OPTION],
  unrequired_dynamic_fields: [MOCK_SIMPLE_DYNAMIC_FIELD_OPTION],
  responsible_users: [MOCK_MODULE_RESPONSIBLE_USER],
  updated_at: '2021-01-02T00:00:00Z',
  analysis: MOCK_MODULE_ANALYSIS_MIGRATION,
};
