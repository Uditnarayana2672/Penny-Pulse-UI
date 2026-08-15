import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'

import { getCategories } from '@/api/categories'
import { createTransaction } from '@/api/transactions'
import { ScreenError, ScreenLoading } from '@/components/ScreenState'
import { ApiError } from '@/lib/apiClient'
import { iconClass } from '@/lib/icons'
import { uuidv7 } from '@/lib/ids'
import { evaluateToMinor, formatExpression, hasPendingOperator, pressKey } from '@/lib/keypad'
import type { KeypadKey } from '@/lib/keypad'
import { formatMinor } from '@/lib/money'
import { queryKeys } from '@/lib/queryClient'
import type { Bucket, CategoryItem, EntryDirection, Kind, Why } from '@/types/api'

/** Expense first, always. The toggle never remembers the last mode — an income entry is
 *  rare, and a screen that opens in the wrong mode costs a tap every single day.
 *
 *  Two options, not three: Transfer needs two accounts and a second row, which is Phase 2. */
const MODES: { direction: EntryDirection; kind: Kind; label: string }[] = [
  { direction: 'out', kind: 'expense', label: 'Expense' },
  { direction: 'in', kind: 'income', label: 'Income' },
]

const BUCKETS: Bucket[] = ['NEEDS', 'WANTS', 'FUTURE', 'DEBT']
const WHYS: Why[] = ['planned', 'impulse', 'social', 'emergency']

const KEYPAD: KeypadKey[] = [
  '1', '2', '3', 'back',
  '4', '5', '6', '-',
  '7', '8', '9', '+',
  '.', '0', '00', '=',
]

const KEY_LABEL: Partial<Record<KeypadKey, string>> = {
  back: '⌫',
  '-': '−',
}

/** Step 4, and the screen the whole app is built around.
 *
 *  Onboarding ends here rather than on a "You're all set!" screen: a user who completed
 *  setup and logged nothing has not been onboarded. The keypad and the category grid share
 *  one screen because a picker is a second screen and a second decision.
 */
export function AddTransaction() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [mode, setMode] = useState(MODES[0])
  const [expression, setExpression] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [merchant, setMerchant] = useState('')
  const [note, setNote] = useState('')
  const [bucketOverride, setBucketOverride] = useState<Bucket | null>(null)
  const [why, setWhy] = useState<Why | null>(null)

  // The id is generated once and reused, so a save that fails and is retried is a replay to
  // the server rather than a second transaction. `edited_before_save` and the elapsed time
  // feed the §5 gate — median entry under ten seconds decides whether Phase 2 happens.
  const idRef = useRef(uuidv7())
  const openedAtRef = useRef(Date.now())
  const editedRef = useRef(false)

  const categories = useQuery({
    queryKey: queryKeys.categories(mode.kind, 'entry_order'),
    queryFn: ({ signal }) =>
      getCategories({ kind: mode.kind, sort: 'entry_order' }, signal),
  })

  const items = categories.data?.items ?? []
  const selected = items.find((item) => item.id === categoryId) ?? null
  const amountMinor = evaluateToMinor(expression)

  // The transaction owns its bucket from the moment of write, so an override is only an
  // override of what the category would have contributed.
  const effectiveBucket: Bucket | null =
    mode.direction === 'in' ? null : (bucketOverride ?? selected?.default_bucket ?? null)

  const save = useMutation({
    mutationFn: createTransaction,
    onSuccess: async () => {
      // Every screen that shows a total is now stale.
      await queryClient.invalidateQueries({ queryKey: queryKeys.categories(mode.kind, 'entry_order') })
      navigate('/', { replace: true })
    },
  })

  const touch = () => {
    editedRef.current = true
  }

  const press = (key: KeypadKey) => {
    touch()
    setExpression((current) => pressKey(current, key))
  }

  const changeMode = (next: (typeof MODES)[number]) => {
    setMode(next)
    // A category is bound to one kind, and the buckets and the why chip only apply to
    // spending. Keeping any of them across a mode switch would send a contradiction.
    setCategoryId(null)
    setBucketOverride(null)
    setWhy(null)
  }

  if (categories.isPending) return <ScreenLoading label="Loading your categories" />

  if (categories.isError) {
    const notOnboarded =
      categories.error instanceof ApiError && categories.error.code === 'onboarding_required'
    return (
      <ScreenError
        title={notOnboarded ? 'Set up first' : 'Cannot load your categories'}
        detail={
          notOnboarded
            ? 'There is no budget to log against yet. Setup takes about a minute.'
            : 'The server is not answering, so there is nothing to pick from. Nothing has been saved.'
        }
        onRetry={
          notOnboarded ? () => navigate('/onboarding', { replace: true }) : () => void categories.refetch()
        }
        retryLabel={notOnboarded ? 'Start setup' : 'Try again'}
      />
    )
  }

  const submit = () => {
    if (amountMinor === null || categoryId === null) return

    save.mutate({
      id: idRef.current,
      direction: mode.direction,
      amount_minor: amountMinor,
      category_id: categoryId,
      // Absent takes the category's default. Income must not carry one at all.
      ...(mode.direction === 'out' && bucketOverride !== null ? { bucket: bucketOverride } : {}),
      ...(mode.direction === 'out' && why !== null ? { why } : {}),
      ...(merchant.trim() !== '' ? { merchant: merchant.trim() } : {}),
      ...(note.trim() !== '' ? { note: note.trim() } : {}),
      source: 'manual',
      entry_method: 'keypad',
      entry_duration_ms: Date.now() - openedAtRef.current,
      edited_before_save: editedRef.current,
    })
  }

  return (
    <div className="mx-auto flex h-full max-w-md flex-col">
      <header
        className="flex items-center gap-3 px-4 pt-2.5 pb-3"
        style={{ borderBottom: '0.5px solid var(--divider)' }}
      >
        <button
          type="button"
          onClick={() => navigate('/', { replace: true })}
          aria-label="Close"
          className="leading-none"
          style={{ color: 'var(--text-dim)' }}
        >
          <i className="ti ti-x text-[19px]" />
        </button>

        <div className="flex flex-1 justify-center gap-0.5">
          {MODES.map((option) => {
            const active = option.direction === mode.direction
            return (
              <button
                key={option.direction}
                type="button"
                onClick={() => changeMode(option)}
                aria-pressed={active}
                className="rounded-lg px-2.5 py-1 text-[13px]"
                style={
                  active
                    ? { background: 'var(--surface-raised)', color: 'var(--text)' }
                    : { color: 'var(--text-muted)' }
                }
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <span className="w-[19px]" aria-hidden="true" />
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pt-4 text-right">
          <div className="numeric text-[42px] leading-none font-medium tracking-tight">
            {amountMinor === null && expression !== ''
              ? `₹${formatExpression(expression)}`
              : formatMinor(amountMinor ?? 0)}
          </div>
          <div className="mt-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
            today
            {selected !== null && ` · ${selected.name}`}
            {effectiveBucket !== null && ` · ${effectiveBucket}`}
          </div>
        </div>

        {items.length === 0 ? (
          <p className="px-4 pt-6 text-[13px]" style={{ color: 'var(--text-muted)' }}>
            No {mode.kind} categories yet.
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2 px-4 pt-3.5">
            {items.map((item) => (
              <CategoryTile
                key={item.id}
                category={item}
                isSelected={item.id === categoryId}
                onSelect={() => {
                  touch()
                  setCategoryId(item.id)
                  setBucketOverride(null)
                  setWhy(null)
                }}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setDetailsOpen((open) => !open)}
          className="mx-4 mt-3.5 flex w-[calc(100%-2rem)] items-center gap-2 rounded-xl px-3 py-2.5 text-[12.5px]"
          style={{ border: '0.5px solid var(--border)', color: 'var(--text-dim)' }}
          aria-expanded={detailsOpen}
        >
          <i className={detailsOpen ? 'ti ti-minus text-[14px]' : 'ti ti-plus text-[14px]'} />
          {detailsOpen ? 'Details' : 'Add details — merchant, note'}
        </button>

        {detailsOpen && (
          <div className="px-4 pt-3">
            <input
              value={merchant}
              onChange={(event) => {
                touch()
                setMerchant(event.target.value)
              }}
              placeholder="Merchant"
              autoComplete="off"
              className="w-full rounded-xl px-3.5 py-2.5 text-[13px] outline-none placeholder:text-[var(--text-muted)]"
              style={{ background: 'var(--surface-soft)', border: '0.5px solid var(--border)' }}
            />
            {/* Never focused on open (delta D2). A note field that steals the keyboard turns
                a five-second entry into a writing exercise. */}
            <input
              value={note}
              onChange={(event) => {
                touch()
                setNote(event.target.value)
              }}
              placeholder="Note (optional)"
              autoComplete="off"
              className="mt-2 w-full rounded-xl px-3.5 py-2.5 text-[13px] outline-none placeholder:text-[var(--text-muted)]"
              style={{ background: 'var(--surface-soft)', border: '0.5px solid var(--border)' }}
            />

            {mode.direction === 'out' && (
              <>
                <ChipRow
                  label="Bucket for this one"
                  options={BUCKETS}
                  value={effectiveBucket}
                  onChange={(next) => {
                    touch()
                    setBucketOverride(next)
                    if (next !== 'WANTS') setWhy(null)
                  }}
                />
                {/* Only when the effective bucket is WANTS — the question "why did you want
                    this?" is meaningless for rent. */}
                {effectiveBucket === 'WANTS' && (
                  <ChipRow
                    label="Why this want"
                    options={WHYS}
                    value={why}
                    onChange={(next) => {
                      touch()
                      setWhy(next)
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}

        <div className="h-3.5" />
      </div>

      {save.isError && (
        <p className="px-4 pb-2 text-center text-[12px] text-spend" role="alert">
          {messageFor(save.error)}
        </p>
      )}

      <div
        className="grid grid-cols-4 gap-px"
        style={{ background: 'var(--border)', borderTop: '0.5px solid var(--border)' }}
      >
        {KEYPAD.map((key) => {
          const isOperator = !/^[0-9.]|00$/.test(key) || key === 'back'
          return (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              aria-label={key === 'back' ? 'Delete last digit' : key}
              className="py-3.5"
              style={{
                background: 'var(--surface)',
                color: isOperator ? 'var(--text-dim)' : 'var(--text)',
                fontSize: isOperator ? '17px' : '19px',
              }}
            >
              {KEY_LABEL[key] ?? key}
            </button>
          )
        })}
      </div>

      <div className="safe-bottom px-4 pt-3 pb-5">
        <button
          type="button"
          onClick={submit}
          disabled={amountMinor === null || categoryId === null || save.isPending}
          aria-busy={save.isPending}
          className="w-full rounded-xl bg-brand py-3.5 text-[15px] font-medium text-on-brand disabled:opacity-40"
        >
          {saveLabel(mode.direction, amountMinor, categoryId, expression, save.isPending)}
        </button>
      </div>
    </div>
  )
}

function CategoryTile({
  category,
  isSelected,
  onSelect,
}: {
  category: CategoryItem
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={isSelected}
      className="flex h-[58px] flex-col items-start justify-between rounded-xl px-2.5 py-2.5 text-left"
      style={{
        background: isSelected ? 'var(--text)' : 'var(--surface-soft)',
        color: isSelected ? 'var(--surface)' : 'var(--text)',
        // Need/Want is a thin left border, never the fill. If the bucket drove the fill the
        // grid would become two colours and users would read labels instead of recognising
        // shapes, which adds a second to every entry forever.
        borderLeft: `2px solid ${isSelected ? 'var(--surface)' : (category.colour || 'var(--border)')}`,
      }}
    >
      <i
        className={`${iconClass(category.icon)} text-[18px]`}
        style={{ color: isSelected ? 'var(--surface)' : 'var(--text-dim)' }}
      />
      {/* `short_label` is the entry-grid tile text and falls back to the full name — four
          columns leave room for "Grocery", not "Groceries". */}
      <span className="w-full truncate text-[11px] font-medium">
        {category.short_label ?? category.name}
      </span>
    </button>
  )
}

function ChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: T[]
  value: T | null
  onChange: (next: T) => void
}) {
  return (
    <div className="mt-3.5">
      <div
        className="text-[10.5px] tracking-[0.06em] uppercase"
        style={{ color: 'var(--text-muted)' }}
      >
        {label}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option === value
          return (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              aria-pressed={active}
              className="rounded-lg px-2.5 py-1.5 text-[11.5px]"
              style={
                active
                  ? { background: 'var(--surface-raised)', color: 'var(--text)' }
                  : { border: '0.5px solid var(--border)', color: 'var(--text-muted)' }
              }
            >
              {option}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** The button says what is missing, so the user never has to guess why it is dim. */
function saveLabel(
  direction: EntryDirection,
  amountMinor: number | null,
  categoryId: string | null,
  expression: string,
  saving: boolean,
): string {
  if (saving) return 'Saving…'
  if (categoryId === null) return 'Pick a category'
  if (amountMinor === null) {
    return hasPendingOperator(expression) ? 'Finish the sum' : 'Enter an amount'
  }
  return direction === 'in'
    ? `Add income ${formatMinor(amountMinor)}`
    : `Save ${formatMinor(amountMinor)}`
}

function messageFor(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Could not reach the server. Nothing was saved.'
  switch (error.code) {
    case 'category_not_found':
      return 'That category no longer exists. Pick another.'
    case 'category_archived':
      return 'That category is archived. Pick another.'
    case 'kind_mismatch':
      return 'That category does not match this mode.'
    case 'onboarding_required':
      return 'Finish setup before logging anything.'
    default:
      return 'Could not save that. Try again.'
  }
}
