import {
  DynamicFieldModuleEnum,
  DynamicFieldOption,
  DynamicFieldTypeEnum,
  DynamicFieldWithType,
  ISimpleDynamicFieldOption,
} from '@/types/api/dynamicFieldTabs';

export const MOCK_DYNAMIC_FIELD: DynamicFieldOption = {
  id: 1,
  name: 'Dynamic field',
  type: DynamicFieldTypeEnum.Text,
  position: 0,
  select_options: null,
  currency: null,
  template: null,
  max_length: 255,
  module: DynamicFieldModuleEnum.Analysis,
  is_required: false,
  is_list_display: false,
  default_value: '',
  columns_count: 0,
  tab: 0,
  group: null,
  editable: true,
  is_active: true,
  dependencies: '',
  creator: 1,
  created_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
  description: null,
};

export const MOCK_DYNAMIC_FIELD_WITH_TYPE: DynamicFieldWithType = {
  default_value: '',
  description: 'Field description',
  id: 1,
  is_required: false,
  module: DynamicFieldModuleEnum.Analysis,
  name: 'Dynamic field with type',
  position: 1,
  select_options: '',
  type: DynamicFieldTypeEnum.Text,
};

export const MOCK_SIMPLE_DYNAMIC_FIELD_OPTION: ISimpleDynamicFieldOption = {
  id: 1,
  is_required: false,
  module: DynamicFieldModuleEnum.Analysis,
  name: 'Simple dynamic field',
};
