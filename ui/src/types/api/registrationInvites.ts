import { BillingInterval, IPlan } from '@/types/api/plans';

export interface IRegistrationInvite {
  initial_analysis_number: number;
  initial_contract_number: number;
  id: number;
  key: string;
  name: string;
  email: string;
  phone: string | null;
  cpf: string;
  avatar: string | null;
  date_joined: string;
  plan: IPlan;
  valid_until: string | null;
  billing_interval: BillingInterval;
  plan_amount_micros: number | null;
  total_amount_micros: number | null;
  total_discount_micros: number | null;
  unit_installment_micros: number | null;
  installments_count: number;
  creator: number;
  cnpj: string | null;
  company: number | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  frontend_url: string;
}
