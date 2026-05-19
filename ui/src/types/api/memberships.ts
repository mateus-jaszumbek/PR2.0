import { ICompany } from '@/types/api/companies';

export interface IMembership {
  id: number;
  user: number;
  company: ICompany;
  is_admin: boolean;
  is_active: boolean;
  own_data_only: boolean;
  created_at: string;
  updated_at: string;
}
