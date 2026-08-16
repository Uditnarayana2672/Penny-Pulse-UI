import { newEmptyAccount } from '@/screens/onboarding/accountDraft'
import type { DraftAccount } from '@/screens/onboarding/accountDraft'
import type { AccountType } from '@/types/api'

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'credit_card', label: 'Credit card' },
  { value: 'loan', label: 'Loan' },
  { value: 'investment', label: 'Investment' },
]

// Two or three is normal use; five is generous. A picker screen would be over-built.
const MAX_ACCOUNTS = 5

interface AccountsStepProps {
  accounts: DraftAccount[]
  onChange: (accounts: DraftAccount[]) => void
}

/** Step 3 (delta D3). Names for where money goes out from — labels, not balances.
 *
 *  There is no balance column in Phase 1 and there will not be one: showing a balance means
 *  owning its correctness forever, it drifts inside two weeks, and a user who sees one wrong
 *  balance stops trusting safe-to-spend too. Skippable, because a first-time user who cannot
 *  name their accounts should still reach the entry screen. */
export function AccountsStep({ accounts, onChange }: AccountsStepProps) {
  const update = (id: string, patch: Partial<DraftAccount>) => {
    onChange(accounts.map((account) => (account.id === id ? { ...account, ...patch } : account)))
  }

  const makeDefault = (id: string) => {
    onChange(accounts.map((account) => ({ ...account, is_default: account.id === id })))
  }

  const remove = (id: string) => {
    const remaining = accounts.filter((account) => account.id !== id)
    // The default has to keep existing if anything does, or the next entry screen has no
    // account preselected and the common case costs a tap.
    if (remaining.length > 0 && !remaining.some((account) => account.is_default)) {
      remaining[0] = { ...remaining[0], is_default: true }
    }
    onChange(remaining)
  }

  const add = () => {
    onChange([...accounts, newEmptyAccount(accounts.length === 0)])
  }

  return (
    <div>
      <h1 className="mt-1.5 text-xl font-medium tracking-tight">Where does it go out from?</h1>
      <p className="mt-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Names only — no balances to keep correct, ever. It answers &ldquo;which card was
        that?&rdquo; on the Records screen. Skip it and you get Cash.
      </p>

      <div className="mt-4 flex flex-col gap-2">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="rounded-2xl border p-3"
            style={{ borderColor: 'var(--border)', background: 'var(--surface-soft)' }}
          >
            <div className="flex items-center gap-2">
              <label htmlFor={`account-name-${account.id}`} className="sr-only">
                Account name
              </label>
              <input
                id={`account-name-${account.id}`}
                value={account.name}
                onChange={(event) => update(account.id, { name: event.target.value })}
                // Generic examples, never brands. Naming a bank reads as a recommendation, and
                // four users of this app do not share one — a placeholder that guesses wrong is
                // worse than one that describes the shape of the answer.
                placeholder="Savings, Wallet, Cash…"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-brand"
                style={{
                  borderColor: 'var(--border-strong)',
                  background: 'var(--surface-raised)',
                }}
              />
              <button
                type="button"
                onClick={() => remove(account.id)}
                aria-label={`Remove ${account.name || 'account'}`}
                className="px-1 text-base leading-none"
                style={{ color: 'var(--text-muted)' }}
              >
                <i className="ti ti-trash" />
              </button>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <label htmlFor={`account-type-${account.id}`} className="sr-only">
                Account type
              </label>
              <select
                id={`account-type-${account.id}`}
                value={account.type}
                onChange={(event) =>
                  update(account.id, { type: event.target.value as AccountType })
                }
                className="rounded-xl border px-2.5 py-2 text-[12.5px] outline-none"
                style={{
                  borderColor: 'var(--border)',
                  background: 'var(--surface-raised)',
                  color: 'var(--text)',
                }}
              >
                {ACCOUNT_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => makeDefault(account.id)}
                aria-pressed={account.is_default}
                className="rounded-full border px-3 py-1.5 text-[11.5px]"
                style={{
                  borderColor: account.is_default
                    ? 'var(--border-strong)'
                    : 'var(--border)',
                  color: account.is_default ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                {account.is_default ? 'Default' : 'Make default'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {accounts.length < MAX_ACCOUNTS && (
        <button
          type="button"
          onClick={add}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-[13px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-dim)' }}
        >
          <i className="ti ti-plus text-sm" />
          Add another
        </button>
      )}
    </div>
  )
}
