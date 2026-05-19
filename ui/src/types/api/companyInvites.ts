export interface ICompanyInvite {
  id: number;
  key: string;
  name: string;
  email: string;
  phone: string | null;
  is_admin: boolean;
  own_data_only: boolean;
  cpf: string | null;
  creator: number;
  company: number;
  created_at: string;
  updated_at: string;
}
