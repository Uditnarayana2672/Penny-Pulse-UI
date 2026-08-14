/** Wire types. Bodies are snake_case in both directions — there is no
 *  case-transformation layer, on purpose: one spelling per field, everywhere. */

export type Direction = 'in' | 'out' | 'transfer'
export type TransferRole = 'from' | 'to'
export type EntryMethod = 'keypad' | 'quick_add' | 'import'

export type Bucket = 'NEEDS' | 'WANTS' | 'FUTURE' | 'DEBT' | 'EXCLUDED'
export type Kind = 'income' | 'expense'
export type Rollover = 'none' | 'carry' | 'carry_capped'
export type Theme = 'system' | 'light' | 'dark'
export type AccountType =
  | 'cash'
  | 'bank'
  | 'wallet'
  | 'credit_card'
  | 'loan'
  | 'investment'

/** The one error shape the API returns, for every status. */
export interface ApiErrorBody {
  code: string
  message: string
  field?: string
}

export interface ApiErrorResponse {
  error: ApiErrorBody
}

/** Paise. Always a positive integer — the sign lives in `direction`. */
export type AmountMinor = number

export interface HealthOut {
  status: string
}

export interface ProfileOut {
  display_name: string | null
  timezone: string
  preferred_currency_code: string
  monthly_income_minor: AmountMinor | null
  month_start_day: number
  /** Wall-clock time in `timezone`, no date and no offset. Deliberately not `_at`. */
  notify_time_local: string | null
  implementation_intention: string | null
  theme: Theme
  role: string
  onboarding_completed_at: string | null
  created_at: string
  updated_at: string
  version: number
}

/** `profile` is null until onboarding has run; `onboarding_required` is what to route on. */
export interface MeOut {
  user_id: string
  email: string | null
  auth_providers: string[]
  onboarding_required: boolean
  currency_code: string
  minor_unit: number
  profile: ProfileOut | null
}

export interface CategoryTemplateOut {
  template_key: string
  name: string
  short_label: string
  icon: string
  colour: string
  kind: Kind
  /** Null on income templates — buckets classify spending, not earning. */
  default_bucket: Bucket | null
  flexibility: number | null
  suggested_share_pct: number | null
  sort_order: number
}

export interface CategoryTemplatesOut {
  template_version: number
  expense: CategoryTemplateOut[]
  income: CategoryTemplateOut[]
}

export interface PreviewBudgetIn {
  monthly_income_minor: AmountMinor
  month_start_day: number
  selected_expense_template_keys: string[]
}

export interface PeriodOut {
  starts_on: string
  ends_on: string
  days_in_period: number
}

export interface BucketAllocationOut {
  pct_needs: number
  pct_wants: number
  pct_future: number
  pct_debt: number
  needs_target_minor: AmountMinor
  wants_target_minor: AmountMinor
  future_target_minor: AmountMinor
  debt_target_minor: AmountMinor
}

export interface SuggestedLimitOut {
  template_key: string
  default_bucket: Bucket
  limit_minor: AmountMinor
}

export interface PreviewBudgetOut {
  currency_code: string
  minor_unit: number
  period: PeriodOut
  bucket_allocation: BucketAllocationOut
  suggested_limits: SuggestedLimitOut[]
  allocated_total_minor: AmountMinor
  unallocated_minor: AmountMinor
  unallocated_note: string | null
}

export interface OnboardingProfileIn {
  display_name?: string | null
  monthly_income_minor: AmountMinor
  month_start_day: number
}

/** Only the id and the template. Everything else is copied server-side from
 *  `category_template`, so a client cannot put a bucket on an income category. */
export interface OnboardingCategoryIn {
  id: string
  template_key: string
  name?: string | null
}

export interface OnboardingAccountIn {
  id: string
  name: string
  type: AccountType
  is_default: boolean
}

export interface OnboardingBudgetLimitIn {
  id: string
  category_id: string
  limit_minor: AmountMinor
}

export interface OnboardingBudgetIn {
  budget_period_id: string
  expected_income_minor: AmountMinor
  pct_needs: number
  pct_wants: number
  pct_future: number
  pct_debt: number
  limits: OnboardingBudgetLimitIn[]
}

/** `budget.budget_period_id` is the idempotency key for the whole call, so it must stay
 *  stable across retries of a failed submit. */
export interface OnboardingCompleteIn {
  profile: OnboardingProfileIn
  categories: OnboardingCategoryIn[]
  accounts: OnboardingAccountIn[]
  budget: OnboardingBudgetIn
}

export interface CategoryOut {
  id: string
  name: string
  short_label: string | null
  icon: string
  colour: string
  kind: Kind
  default_bucket: Bucket | null
  flexibility: number | null
  template_key: string | null
  is_pinned: boolean
  is_system: boolean
  is_archived: boolean
  parent_id: string | null
  created_at: string
  updated_at: string
  version: number
}

export interface AccountOut {
  id: string
  name: string
  type: AccountType
  icon: string | null
  is_default: boolean
  is_archived: boolean
  created_at: string
  updated_at: string
  version: number
}

export interface BudgetPeriodOut {
  id: string
  starts_on: string
  ends_on: string
  days_in_period: number
  expected_income_minor: AmountMinor
  pct_needs: number
  pct_wants: number
  pct_future: number
  pct_debt: number
  carried_from_budget_period_id: string | null
  review_dismissed_at: string | null
  created_at: string
  updated_at: string
  version: number
}

export interface BudgetLimitOut {
  id: string
  category_id: string
  limit_minor: AmountMinor
  carried_in_minor: AmountMinor
  effective_limit_minor: AmountMinor
  rollover: Rollover
  rollover_cap_minor: AmountMinor | null
  version: number
}

export interface OnboardingCompleteOut {
  currency_code: string
  minor_unit: number
  profile: ProfileOut
  categories: CategoryOut[]
  accounts: AccountOut[]
  budget_period: BudgetPeriodOut
  budget_limits: BudgetLimitOut[]
}
