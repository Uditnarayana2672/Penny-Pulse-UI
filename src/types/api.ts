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

/** The one error shape the API returns, for every status.
 *
 *  `details` is present only on conflicts whose answer is structured — the categories a
 *  near-duplicate matched (6.2), the count that blocked a hard delete (6.6). It is
 *  `unknown` rather than a union of every payload: each screen narrows it to the shape its
 *  own `code` implies, so adding a new one never touches this file. */
export interface ApiErrorBody {
  code: string
  message: string
  field?: string
  details?: unknown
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

// ---------- categories (page 6, feature 6.1) ----------

/** Only two accepted values. Manual drag ordering is deliberately not one of them. */
export type CategorySort = 'name' | 'entry_order'

export interface CategoryStats {
  transaction_count: number
  spent_minor: AmountMinor
  /** Null for a category with no transactions in the window — unranked, and sorted last. */
  usage_rank_30d: number | null
  /** All-time, not period-scoped: the row reads "last 11 Aug", meaning the last one.
   *  A spec delta — it appears nowhere in the written contract, but the screen needs it
   *  and the client may not derive a number the API did not send. */
  last_txn_at: string | null
}

/** `CategoryOut` plus the two fields the list adds. Modelled as one type rather than two
 *  because the fifteen shared fields are identical across onboarding, 6.1, 6.2 and 6.3. */
export interface CategoryItem extends CategoryOut {
  /** Non-deleted transactions. Always sent, so the row can choose Delete versus Archive
   *  without a probe request. The hard-delete guard counts differently on purpose. */
  total_transaction_count: number
  /** Which pack `icon` belongs to. Derived from the token, sent so the client never parses it. */
  icon_pack_key: string
  /** What to draw. An unknown token resolves server-side, so this is never empty and the
   *  client needs no token-to-glyph table of its own. */
  resolved_render_value: string
  /** Present only when the request asked for stats. */
  stats: CategoryStats | null
}

export interface CategoryListOut {
  currency_code: string
  minor_unit: number
  /** Null until a period has been materialised. */
  budget_period_id: string | null
  items: CategoryItem[]
  /** Always null in Phase 1 — the page size is far above the realistic row count. */
  next_cursor: string | null
}

// ---------- accounts (settings) ----------

/** What the user said an account held, and when they said it.
 *
 *  **Not a balance** (D3). It is one observation with a date attached, and the screen renders
 *  it as "₹12,400 as of 17 Aug" for exactly that reason — a bare figure reads as a live balance,
 *  which is the claim Phase 1 does not make and would drift within two weeks.
 *
 *  `is_locked` turns true once the account has a transaction, because a `balance_anchor` is an
 *  immutable observation. Use it to hide the edit rather than letting the user type into a 409. */
export interface OpeningBalance {
  amount_minor: number
  observed_at: string
  observed_on_local: string
  is_locked: boolean
}

export interface Account {
  id: string
  name: string
  type: AccountType
  icon: string | null
  /** Derived from `type` by the server. A credit card is a liability whatever a body claims. */
  is_liability: boolean
  is_default: boolean
  is_archived: boolean
  transaction_count: number
  /** Null when the user has not said. That absence renders as "not set", never as zero. */
  opening_balance: OpeningBalance | null
  created_at: string
  updated_at: string
  version: number
}

/** No total, deliberately: summing these would be the net-worth figure D3 refuses. */
export interface AccountList {
  currency_code: string
  minor_unit: number
  items: Account[]
}

export interface AccountCreateIn {
  id: string
  name: string
  type?: AccountType
  is_default?: boolean
  icon?: string | null
  /** Omit to leave unset. `0` is a real observation — an emptied wallet — not "unset". */
  opening_balance_minor?: number | null
}

export interface AccountPatchIn {
  name?: string
  type?: AccountType
  is_default?: boolean
  icon?: string | null
  opening_balance_minor?: number | null
}

export interface AccountArchiveOut {
  id: string
  is_archived: boolean
  version: number
}

/** A preset this user has no category for yet.
 *
 *  Onboarding offers the starter templates once; this is the way back to one that was
 *  unticked, and the only route to the wider set `0012` added. Every field is what
 *  `POST /categories` wants, because adding one is an ordinary create rather than a second
 *  write path — which is what gives it the same idempotency and duplicate handling. */
export interface CategorySuggestion {
  template_key: string
  name: string
  short_label: string
  icon: string
  icon_pack_key: string
  /** What to draw. Resolved server-side, so the client still needs no token-to-glyph table. */
  resolved_render_value: string
  colour: string
  default_bucket: Bucket | null
  flexibility: number | null
}

export interface CategorySuggestionList {
  items: CategorySuggestion[]
}

// ---------- transactions (page 3, feature 3.2) ----------

export type Why = 'planned' | 'impulse' | 'social' | 'emergency'

export type Source = 'manual' | 'voice' | 'nl_text' | 'recurring' | 'inbox' | 'import' | 'adjustment'

/** `transfer` exists in the database but needs two accounts and a second row: Phase 2. */
export type EntryDirection = 'in' | 'out'

export interface TxnCreate {
  /** Client-generated UUIDv7, and the idempotency key. Generate once, reuse on retry. */
  id: string
  direction: EntryDirection
  amount_minor: AmountMinor
  category_id: string
  occurred_at?: string
  /** Omitted takes the category's default; must be absent entirely for income. */
  bucket?: Bucket | null
  why?: Why | null
  note?: string | null
  merchant?: string | null
  source?: Source
  account_id?: string | null
  entry_method?: EntryMethod
  entry_duration_ms?: number
  edited_before_save?: boolean
}

export interface TxnCategoryOut {
  id: string
  name: string
  icon: string
  colour: string
  kind: Kind
  default_bucket: Bucket | null
}

export interface TxnOut {
  id: string
  direction: EntryDirection
  amount_minor: AmountMinor
  category: TxnCategoryOut
  bucket: Bucket | null
  occurred_at: string
  created_at: string
  updated_at: string
  why: Why | null
  note: string | null
  merchant: string | null
  source: Source
  is_excluded: boolean
  row_style: 'normal' | 'transfer' | 'adjustment' | 'recurring'
  budget_period_id: string | null
  version: number
}

export interface CategoryImpactOut {
  effective_limit_minor: AmountMinor
  spent_minor: AmountMinor
  /** May be negative. The client must render that rather than clamping it. */
  remaining_minor: AmountMinor
  /** Null when the effective limit is zero — there is no percentage of nothing. */
  spent_pct: number | null
  pace_pct: number
  pace_status: 'breached' | 'over_pace' | 'under_pace' | 'on_pace'
  breached: boolean
}

export interface BudgetImpactOut {
  budget_period_id: string
  /** Null for income, and for an expense in a category with no limit this period. */
  category: CategoryImpactOut | null
  safe_to_spend: { displayed_minor: AmountMinor }
}

export interface HabitOut {
  current: number
  longest: number
  logged_today: boolean
  /** Whether this save is what turned today from unlogged to logged. Animate once. */
  incremented: boolean
}

export interface TxnCreateOut {
  currency_code: string
  minor_unit: number
  transaction: TxnOut
  budget_impact: BudgetImpactOut
  habit: HabitOut
}

/** ---- Icon catalog (0011) ------------------------------------------------
 *
 *  The payoff of the catalog: a new emoji pack is seed rows, and this file does not
 *  change. `renderer` is a plain string, not a union, so a renderer the client has never
 *  heard of is skipped rather than rejected. */
export interface IconPackOut {
  pack_key: string
  label: string
  renderer: string
  sort_order: number
}

export interface IconAssetOut {
  token: string
  pack_key: string
  render_value: string
  label: string
  keywords: string[]
  /** Orders the picker; never filters it. */
  kind_hint: Kind | null
  sort_order: number
}

export interface ColourSwatchOut {
  hex: string
  label: string
  sort_order: number
}

export interface IconCatalogOut {
  catalog_version: string
  packs: IconPackOut[]
  icons: IconAssetOut[]
  colours: ColourSwatchOut[]
}

/** ---- Category writes (6.2-6.6) ----------------------------------------- */

export interface CategoryCreateIn {
  id: string
  name: string
  icon: string
  colour: string
  kind: Kind
  default_bucket?: Bucket | null
  flexibility?: number | null
  short_label?: string | null
  /** Overrides a near-duplicate only. An exact clash is never overridable. */
  force?: boolean
  /** Set only when the category came from a preset. It is what makes the suggestion
   *  disappear afterwards — the server subtracts templates already spoken for by this
   *  column. The New button sends nothing here. */
  template_key?: string | null
}

export interface CategoryPatchIn {
  name?: string
  icon?: string
  colour?: string
  short_label?: string
  default_bucket?: Bucket
  flexibility?: number
  is_pinned?: boolean
  /** Meaningful only alongside a real `default_bucket` change. */
  apply_to_past?: boolean
}

export interface BucketChangeOut {
  applied_to_past: boolean
  past_transactions_updated: number
  note: string
}

export interface CategoryUpdateOut extends CategoryItem {
  bucket_change: BucketChangeOut
}

export interface CategoryArchiveOut {
  id: string
  name: string
  is_archived: boolean
  archived_at: string | null
  total_transaction_count: number
  current_period_limit_retained: boolean
  carried_to_next_period: boolean
  version: number
}

export interface CategoryRestoreOut {
  id: string
  name: string
  is_archived: boolean
  archived_at: string | null
  total_transaction_count: number
  version: number
}

export interface BudgetLimitsMergedOut {
  budget_period_id: string
  source_limit_minor: AmountMinor
  target_limit_before_minor: AmountMinor
  target_limit_after_minor: AmountMinor
}

export interface MergeOut {
  source_category_id: string
  target_category_id: string
  transactions_moved: number
  budget_limits_merged: BudgetLimitsMergedOut | null
  past_periods_untouched: boolean
  source_archived: boolean
  audit_log_id: string
}

/** The `details` payload on a 409 `near_duplicate_category`. Narrowed at the call site
 *  from `ApiError.details`, which is `unknown`. */
export interface NearDuplicateMatch {
  id: string
  name: string
  similarity: number
  /** `similarity`, or `synonym_group:<key>`. */
  reason: string
  total_transaction_count: number
}

export interface NearDuplicateDetails {
  matches: NearDuplicateMatch[]
  overridable: boolean
}

/** The `details` payload on a 409 `category_not_empty`. */
export interface CategoryNotEmptyDetails {
  total_transaction_count: number
  blocked_by: 'transaction' | 'past_budget_limit'
  alternatives: string[]
}
