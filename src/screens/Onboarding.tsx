import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'

import {
  completeOnboarding,
  getCategoryTemplates,
  getMe,
  previewBudget,
} from '@/api/onboarding'
import { ScreenError, ScreenLoading } from '@/components/ScreenState'
import { ApiError } from '@/lib/apiClient'
import { uuidv7 } from '@/lib/ids'
import { parseToMinor } from '@/lib/money'
import { queryKeys } from '@/lib/queryClient'
import { AccountsStep } from '@/screens/onboarding/AccountsStep'
import { newCashAccount } from '@/screens/onboarding/accountDraft'
import type { DraftAccount } from '@/screens/onboarding/accountDraft'
import { BudgetPreviewStep } from '@/screens/onboarding/BudgetPreviewStep'
import { IncomeCategoriesStep } from '@/screens/onboarding/IncomeCategoriesStep'
import { OnboardingChrome } from '@/screens/onboarding/OnboardingChrome'
import { WelcomeStep } from '@/screens/onboarding/WelcomeStep'
import type { CategoryTemplateOut } from '@/types/api'

type Step = 'welcome' | 'income' | 'accounts' | 'budget'

const STEP_ORDER: Step[] = ['welcome', 'income', 'accounts', 'budget']

/** Five, not four. The fifth is logging a real expense on the entry screen, which is where
 *  this flow ends — a user who completed setup and logged nothing has not been onboarded. */
const TOTAL_STEPS = 5

const DEFAULT_MONTH_START_DAY = '1'

/** The server's `message` is for logs; the wording here is the client's own. Only `code` and
 *  `field` are branched on, so a reworded server message cannot change what a user reads. */
function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Could not reach the server. Check your connection and try again.'
  }
  switch (error.code) {
    case 'onboarding_already_complete':
      return 'This account is already set up.'
    case 'validation_failed':
    case 'rule_violation':
      return error.field === undefined
        ? 'Something in your setup was not accepted. Check your entries.'
        : `Check the ${error.field.replaceAll('_', ' ').replaceAll('.', ' ')} — the server did not accept it.`
    case 'unauthenticated':
      return 'Your session expired. Sign in again.'
    default:
      return 'Could not save your setup. Try again.'
  }
}

/**
 * Welcome → income and categories → accounts → seeded budget → the entry screen.
 *
 * Nothing is written until the last step's button. That is a promise the copy makes on step
 * one, and it is what makes backing out free: the whole bootstrap is one atomic POST, so
 * there is no half-finished state on the server to resume or clean up.
 *
 * Every id is generated once and memoised, so a submit that fails and is retried carries the
 * same ids and the server treats it as a replay rather than a second setup.
 */
export function Onboarding() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [step, setStep] = useState<Step>('welcome')
  const [income, setIncome] = useState('')
  const [monthStartDay, setMonthStartDay] = useState(DEFAULT_MONTH_START_DAY)
  // Tracking removals rather than selections means all twelve start chosen with no effect
  // to synchronise once the templates arrive.
  const [deselected, setDeselected] = useState<Set<string>>(new Set())
  const [accounts, setAccounts] = useState<DraftAccount[]>(() => [newCashAccount()])
  // Only the limits the user actually changed, keyed by template. Holding overrides rather
  // than a full copy of the suggestion means a new suggestion is picked up automatically for
  // every row the user has not touched.
  const [limitEdits, setLimitEdits] = useState<Map<string, number>>(new Map())

  const idsRef = useRef(new Map<string, string>())
  const idFor = (key: string): string => {
    const existing = idsRef.current.get(key)
    if (existing !== undefined) return existing
    const created = uuidv7()
    idsRef.current.set(key, created)
    return created
  }

  const me = useQuery({ queryKey: queryKeys.profile, queryFn: ({ signal }) => getMe(signal) })
  const templates = useQuery({
    queryKey: queryKeys.categoryTemplates,
    queryFn: ({ signal }) => getCategoryTemplates(signal),
  })

  const expenseTemplates = templates.data?.expense ?? []
  const incomeTemplates = templates.data?.income ?? []
  const selectedKeys = expenseTemplates
    .filter((template) => !deselected.has(template.template_key))
    .map((template) => template.template_key)

  const incomeMinor = parseToMinor(income)
  const dayNumber = Number(monthStartDay)
  const dayIsValid = Number.isInteger(dayNumber) && dayNumber >= 1 && dayNumber <= 28
  const detailsAreComplete = incomeMinor !== null && dayIsValid && selectedKeys.length > 0

  const preview = useQuery({
    queryKey: queryKeys.budgetPreview(
      incomeMinor ?? 0,
      dayIsValid ? dayNumber : 0,
      selectedKeys,
    ),
    queryFn: () =>
      previewBudget({
        monthly_income_minor: incomeMinor ?? 0,
        month_start_day: dayNumber,
        selected_expense_template_keys: selectedKeys,
      }),
    enabled: step === 'budget' && detailsAreComplete,
  })

  const commit = useMutation({
    mutationFn: completeOnboarding,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.profile })
      // Onboarding ends inside the entry screen, never on a "You're all set!" screen.
      navigate('/add', { replace: true })
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.code === 'onboarding_already_complete') {
        // Already set up on another device. Nothing to fix — go where they were going.
        await queryClient.invalidateQueries({ queryKey: queryKeys.profile })
        navigate('/', { replace: true })
      }
    },
  })

  if (me.isPending || templates.isPending) return <ScreenLoading label="Getting things ready" />

  // Both of these used to fall through. `me.isPending` goes false on failure too, and
  // `me.data?.onboarding_required` is then `undefined` rather than `false` — so a backend
  // that was down rendered the whole flow with no profile and no categories behind it.
  if (me.isError || templates.isError) {
    return (
      <ScreenError
        title="Cannot reach Penny Pulse"
        detail="The server is not answering, so setup cannot start yet. Nothing has been saved, so retrying is safe."
        onRetry={() => {
          void me.refetch()
          void templates.refetch()
        }}
      />
    )
  }

  if (me.data === undefined || templates.data === undefined) {
    return <ScreenLoading label="Getting things ready" />
  }

  if (me.data.onboarding_required === false) return <Navigate to="/" replace />

  const stepIndex = STEP_ORDER.indexOf(step)
  const goBack = stepIndex === 0 ? null : () => setStep(STEP_ORDER[stepIndex - 1])

  // Any of these three changes what the server would suggest, so a limit the user tuned
  // against the old suggestion is no longer meaningful. Cleared explicitly at each call site
  // rather than in an effect watching the query key — the same three places already own the
  // inputs, and an effect here would fire once more than it needs to on mount.
  const changeIncome = (next: string) => {
    setIncome(next)
    setLimitEdits(new Map())
  }

  const changeMonthStartDay = (next: string) => {
    setMonthStartDay(next)
    setLimitEdits(new Map())
  }

  const toggleCategory = (templateKey: string) => {
    setLimitEdits(new Map())
    setDeselected((current) => {
      const next = new Set(current)
      if (next.has(templateKey)) next.delete(templateKey)
      else next.add(templateKey)
      return next
    })
  }

  const editLimit = (templateKey: string, limitMinor: number) => {
    setLimitEdits((current) => new Map(current).set(templateKey, limitMinor))
  }

  /** The limit to commit for a template: what the user set, else what the server suggested. */
  const limitToCommit = (templateKey: string, suggested: number): number => {
    const edited = limitEdits.get(templateKey)
    return edited === undefined ? suggested : edited
  }

  const namedAccounts = accounts.filter((account) => account.name.trim() !== '')

  const submit = () => {
    if (preview.data === undefined || incomeMinor === null) return

    const templateKeys = [
      ...selectedKeys,
      ...incomeTemplates.map((template) => template.template_key),
    ]

    commit.mutate({
      profile: { monthly_income_minor: incomeMinor, month_start_day: dayNumber },
      categories: templateKeys.map((key) => ({
        id: idFor(`category:${key}`),
        template_key: key,
      })),
      accounts: namedAccounts.map((account) => ({
        id: account.id,
        name: account.name.trim(),
        type: account.type,
        is_default: account.is_default,
      })),
      budget: {
        budget_period_id: idFor('budget-period'),
        expected_income_minor: incomeMinor,
        pct_needs: preview.data.bucket_allocation.pct_needs,
        pct_wants: preview.data.bucket_allocation.pct_wants,
        pct_future: preview.data.bucket_allocation.pct_future,
        pct_debt: preview.data.bucket_allocation.pct_debt,
        limits: preview.data.suggested_limits.map((limit) => ({
          id: idFor(`limit:${limit.template_key}`),
          category_id: idFor(`category:${limit.template_key}`),
          limit_minor: limitToCommit(limit.template_key, limit.limit_minor),
        })),
      },
    })
  }

  return (
    <OnboardingChrome
      stepNumber={stepIndex + 1}
      totalSteps={TOTAL_STEPS}
      onBack={commit.isPending ? null : goBack}
      ctaLabel={ctaLabel(step, namedAccounts.length, commit.isPending)}
      ctaDisabled={ctaIsDisabled(step, detailsAreComplete, preview.data !== undefined, commit.isPending)}
      ctaBusy={commit.isPending}
      onCta={step === 'budget' ? submit : () => setStep(STEP_ORDER[stepIndex + 1])}
      hint={
        commit.isError
          ? messageFor(commit.error)
          : hintFor(step, income, incomeMinor, dayIsValid, selectedKeys.length)
      }
    >
      {step === 'welcome' && <WelcomeStep email={me.data?.email ?? null} />}

      {step === 'income' && (
        <IncomeCategoriesStep
          income={income}
          onIncome={changeIncome}
          monthStartDay={monthStartDay}
          onMonthStartDay={changeMonthStartDay}
          templates={expenseTemplates}
          selectedKeys={selectedKeys}
          onToggle={toggleCategory}
        />
      )}

      {step === 'accounts' && <AccountsStep accounts={accounts} onChange={setAccounts} />}

      {step === 'budget' && (
        <BudgetPreviewStep
          preview={preview.data}
          isPending={preview.isPending}
          isError={preview.isError}
          onRetry={() => void preview.refetch()}
          templatesByKey={byTemplateKey(expenseTemplates)}
          edits={limitEdits}
          onEdit={editLimit}
          onResetEdits={() => setLimitEdits(new Map())}
        />
      )}
    </OnboardingChrome>
  )
}

function byTemplateKey(templates: CategoryTemplateOut[]): Map<string, CategoryTemplateOut> {
  return new Map(templates.map((template) => [template.template_key, template]))
}

function ctaLabel(step: Step, namedAccounts: number, saving: boolean): string {
  if (step === 'budget') return saving ? 'Saving…' : 'Save and log my first expense'
  if (step === 'accounts' && namedAccounts === 0) return 'Skip for now'
  if (step === 'welcome') return 'Get started'
  return 'Continue'
}

function ctaIsDisabled(
  step: Step,
  detailsAreComplete: boolean,
  previewIsReady: boolean,
  saving: boolean,
): boolean {
  if (saving) return true
  if (step === 'income') return !detailsAreComplete
  if (step === 'budget') return !previewIsReady
  return false
}

function hintFor(
  step: Step,
  income: string,
  incomeMinor: number | null,
  dayIsValid: boolean,
  selectedCount: number,
): string | null {
  if (step === 'income') {
    // `parseToMinor` returns 0 for "0", which is falsy — compare against null.
    if (income !== '' && incomeMinor === null) return 'Enter income as a number, like 26250.'
    if (!dayIsValid) return 'Salary day is 1 to 28, so every month contains one.'
    if (selectedCount === 0) return 'Keep at least one category to budget against.'
    return null
  }
  if (step === 'accounts') {
    return 'Names only. Penny Pulse never shows a balance it would have to keep correct.'
  }
  if (step === 'budget') {
    return 'This creates your profile, categories and first budget in one go.'
  }
  return null
}
