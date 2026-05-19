import { IPlanPricingWithPlanId, IPlanSubscription } from '@/types/api/plans';

type CompanyPlanSubscription = Omit<IPlanSubscription, 'plan_pricing'> & {
  plan_pricing: IPlanPricingWithPlanId;
};

export interface ICompany {
  id: number;
  display_name: string;
  full_name: string;
  cnpj: string | null;
  cpf: string | null;
  creator: number;
  created_at: string;
  updated_at: string;
  email: string | null;
  phone: string | null;
  alternative_phone: string | null;
  subscriptions: CompanyPlanSubscription[];
  website_url: string | null;
  logo: string | null;
  state_registration: string | null;
  zipcode: string | null;
  number: string | null;
  street: string | null;
  neighbourhood: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  complement: string | null;
  last_analysis_stage: number | null;
  last_contracts_stage: number | null;
}
