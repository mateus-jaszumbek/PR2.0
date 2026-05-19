export enum BillingInterval {
  MONTHLY = 'monthly',
  QUARTERLY = 'quarterly',
  SEMIANNUALLY = 'semiannually',
  ANNUALLY = 'annually',
}

export enum PlanSubscriptionActionFlag {
  ACTIVATED = 'activated',
  FINISHED = 'finished',
  SUSPENDED = 'suspended',
  SCHEDULED_SUSPEND = 'scheduled_suspend',
  UPDATED = 'updated',
}

export interface IPlanPricing {
  id: number;
  plan: IPlan;
  total_amount_micros: number;
  billing_interval: BillingInterval;
  created_at: string;
  updated_at: string;
}

export interface IPlanPricingWithPlanId extends Omit<IPlanPricing, 'plan'> {
  plan: number;
}

export interface IPlan {
  id: number;
  code: string;
  name: string;
  description: string;
  pricings: IPlanPricingWithPlanId[];
  is_customer_portal_available: boolean;
  is_analyze_module_available: boolean;
  is_contract_module_available: boolean;
  is_user_quota_limited: boolean;
  user_quota_count: number;
  is_contract_quota_limited: boolean;
  contract_quota_count: number;
  is_storage_usage_quota_limited: boolean;
  storage_usage_quota_megabytes: number;
  is_email_sending_quota_limited: boolean;
  email_sending_quota_count: number;
  is_whatsapp_sending_quota_limited: boolean;
  whatsapp_sending_quota_count: number;
  created_at: string;
  updated_at: string;
}

export interface IPlanSubscription {
  id: number;
  company: number;
  plan: IPlan;
  is_customer_portal_available: boolean;
  is_analyze_module_available: boolean;
  is_contract_module_available: boolean;
  is_user_quota_limited: boolean;
  user_quota_count: number;
  is_contract_quota_limited: boolean;
  contract_quota_count: number;
  is_storage_usage_quota_limited: boolean;
  storage_usage_quota_megabytes: number;
  is_email_sending_quota_limited: boolean;
  email_sending_quota_count: number;
  is_whatsapp_sending_quota_limited: boolean;
  whatsapp_sending_quota_count: number;
  plan_pricing: IPlanPricing;
  total_amount_micros: number;
  total_discount_micros: number;
  unit_installment_micros: number | null;
  installments_count: number;
  suspension_applied_at: string | null;
  suspension_scheduled_to: string | null;
  suspension_requested_at: string | null;
  suspension_requested_by: { id: number; name: string; email: string } | null;
  suspension_cancelled_at: string | null;
  suspension_observations: string | null;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  next_renewal_at: string | null;
}

export interface IPlanSubscriptionLog {
  id: number;
  subscription: Omit<IPlanSubscription, 'plan_pricing'> & {
    plan_pricing: IPlanPricingWithPlanId;
  };
  company: number;
  user: IPlanSubscriptionLogUser;
  action_flag: PlanSubscriptionActionFlag;
  action_time: string;
  observations: string | null;
}

export interface IPlanSubscriptionLogUser {
  id: number;
  name: string;
  email: string;
}
