import { IMembership } from '@/types/api/memberships';
import { MOCK_COMPANY } from '@/utils/testUtils/__mocks__/mockCompany';

export const MOCK_MEMBERSHIPS: IMembership[] = [
  {
    id: 1,
    user: 1,
    company: MOCK_COMPANY,
    is_admin: false,
    is_active: true,
    own_data_only: false,
    created_at: '2021-01-01T00:00:00Z',
    updated_at: '2021-01-02T00:00:00Z',
  },
  {
    id: 2,
    user: 2,
    company: { ...MOCK_COMPANY, id: 2 },
    is_admin: false,
    is_active: true,
    own_data_only: false,
    created_at: '2021-02-01T00:00:00Z',
    updated_at: '2021-02-02T00:00:00Z',
  },
  {
    id: 3,
    user: 3,
    company: { ...MOCK_COMPANY, id: 3 },
    is_admin: true,
    is_active: false,
    own_data_only: false,
    created_at: '2021-03-01T00:00:00Z',
    updated_at: '2021-03-02T00:00:00Z',
  },
];
