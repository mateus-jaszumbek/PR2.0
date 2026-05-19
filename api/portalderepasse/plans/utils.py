from portalderepasse.plans.text_choices import BillingInterval

interval_to_months = {
    BillingInterval.MONTHLY: 1,
    BillingInterval.QUARTERLY: 3,
    BillingInterval.SEMIANNUALLY: 6,
    BillingInterval.ANNUALLY: 12,
}
