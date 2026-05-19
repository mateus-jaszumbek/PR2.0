export enum DynamicFieldTypeEnum {
  Text = 'text',
  Date = 'date',
  Datetime = 'datetime',
  Time = 'time',
  Checkbox = 'checkbox',
  Boolean = 'boolean',
  Currency = 'currency',
  CPF = 'cpf',
  CNPJ = 'cnpj',
  Select = 'select',
  Integer = 'integer',
  Decimal = 'decimal',
  Phone = 'phone',
  Email = 'email',
  Document = 'document',
}

export enum DynamicFieldModuleEnum {
  Customers = 'customers',
  Analysis = 'analysis',
  Contracts = 'contracts',
}

export interface DynamicFieldTab {
  id: number;
  company: number;
  name: string;
  template: number;
  is_mandatory: boolean;
  is_fixed: boolean;
  module: DynamicFieldModuleEnum;
  creator: number;
  position: number;
  created_at: string;
  updated_at: string;
  groups: DynamicFieldGroup[];
  no_groups_dynamic_fields: DynamicFieldOption[];
}

export interface DynamicFieldGroup {
  id: number;
  company: number;
  name: string;
  template: number;
  creator: number;
  tab: number;
  position: number;
  is_mandatory: boolean;
  created_at: string;
  updated_at: string;
  fields: DynamicFieldOption[];
}

export interface DynamicFieldOption {
  id: number;
  name: string;
  type: DynamicFieldTypeEnum;
  position: number;
  select_options: string[] | null;
  currency: string | null;
  template: number | null;
  max_length: number;
  module: DynamicFieldModuleEnum;
  is_required: boolean;
  is_list_display: boolean;
  default_value: string;
  columns_count: number;
  tab: number;
  group: number | null;
  editable: boolean;
  is_active: boolean;
  dependencies: string;
  creator: number;
  created_at: string;
  updated_at: string;
  description: string | null;
}

export interface DynamicFieldGroupWithFields {
  id: number;
  company: number;
  name: string;
  template: number;
  creator: number;
  tab: number;
  position: number;
  created_at: string;
  updated_at: string;
  fields: DynamicFieldWithType[];
}

export interface DynamicFieldWithType {
  id: number;
  name: string;
  description: string | null;
  type: DynamicFieldTypeEnum;
  module: DynamicFieldModuleEnum;
  is_required: boolean;
  position: number;
  default_value: string;
  select_options: string;
}

export interface ISimpleDynamicFieldOption {
  id: number;
  name: string;
  module: string;
  is_required: boolean;
}
