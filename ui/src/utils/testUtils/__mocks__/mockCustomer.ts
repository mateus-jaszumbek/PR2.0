import {
  Customer,
  CustomerListItem,
  DynamicValue,
  Field,
  ICustomerDocument,
} from '@/types/api/customers';
import { MOCK_DYNAMIC_FIELD_WITH_TYPE } from '@/utils/testUtils/__mocks__/dynamicField';

export const MOCK_CUSTOMER_DOCUMENT: ICustomerDocument = {
  created_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
  creator: 1,
  dynamic_field: MOCK_DYNAMIC_FIELD_WITH_TYPE,
  expires_at: '2022-01-02T00:00:00Z',
  file: '',
  id: 1,
  issued_at: null,
};

export const MOCK_CUSTOMER_FIELD: Field = {
  default_value: '',
  id: 1,
  is_required: false,
  module: 'analysis',
  name: 'Field name',
  select_options: [],
  type: 'text',
};

export const MOCK_CUSTOMER_DYNAMIC_VALUE: DynamicValue = {
  field: MOCK_CUSTOMER_FIELD,
  id: 1,
  value: 'field value',
};

export const MOCK_CUSTOMER: Customer = {
  created_at: '2021-01-02T00:00:00Z',
  updated_at: '2021-01-02T00:00:00Z',
  creator: 1,
  documents: [MOCK_CUSTOMER_DOCUMENT],
  dynamic_values: [MOCK_CUSTOMER_DYNAMIC_VALUE],
  id: 1,
};

export const MOCK_CUSTOMER_LIST_ITEM: CustomerListItem = {
  ...MOCK_CUSTOMER,
  analysis_count: 1,
  contract_count: 1,
};
