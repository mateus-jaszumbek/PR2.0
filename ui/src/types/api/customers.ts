import { DynamicFieldWithType } from '@/types/api/dynamicFieldTabs';

export interface Customer {
  created_at: string;
  creator: number;
  dynamic_values: DynamicValue[];
  documents: ICustomerDocument[];
  id: number;
  updated_at: string;
}

export interface ICustomerDocument {
  id: number;
  file: string;
  dynamic_field: DynamicFieldWithType;
  issued_at: string | null;
  expires_at: string | null;
  creator: number;
  created_at: string;
  updated_at: string;
}

export interface DynamicValue {
  id: number;
  field: Field;
  value: string;
}

export interface Field {
  id: number;
  name: string;
  type: string;
  default_value: string | null;
  is_required: boolean;
  module: string;
  select_options: any;
}

export interface SimpleDynamicValue extends Omit<DynamicValue, 'field'> {
  field: number;
}

export interface CustomerWithSimpleField
  extends Omit<Customer, 'dynamic_values'> {
  dynamic_values: SimpleDynamicValue[];
}

export interface CustomerListItem extends Customer {
  analysis_count: number;
  contract_count: number;
}
