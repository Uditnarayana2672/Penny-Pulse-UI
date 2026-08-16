import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { archiveAccount, createAccount, restoreAccount, updateAccount } from '@/api/accounts'
import { ApiError } from '@/lib/apiClient'
import { uuidv7 } from '@/lib/ids'
import { formatMinor, parseToMinor } from '@/lib/money'
import { queryKeys } from '@/lib/queryClient'
// Reused rather than copied. Second use of this sheet outside the categories screen would be
// the point to move it to `src/components/`; this codebase extracts on the third occurrence.
import { BottomSheet } from '@/screens/categories/BottomSheet'
import {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_LABEL,
  accountMessageFor,
  lockReason,
} from '@/screens/accounts/accountPresentation'
import type { ToastMessage } from '@/screens/categories/Toast'
import type { Account, AccountType } from '@/types/api'

interface AccountSheetProps {
  /** `null` creates. Anything else edits that row. */
  account: Account | null
  onClose: () => void
  onDone: (message: ToastMessage) => void
}

/** Add or edit one account: name, type, default, and the opening amount.
 *
 *  The amount is the only field with a rule behind it. It is stored as a `balance_anchor`
 *  observation, not a column, and it freezes once the account has a transaction — so when
 *  `lockReason` returns a string the input is replaced by that sentence rather than disabled
 *  without explanation. Letting the user type into a field that will 409 is the worse version.
 *
 *  **No balance is shown or computed anywhere here** (D3). The amount is echoed back with the
 *  date it was observed and never netted against spending.
 */
export function AccountSheet({ account, onClose, onDone }: AccountSheetProps) {
  const queryClient = useQueryClient()
  const isEdit = account !== null

  const [name, setName] = useState(account?.name ?? '')
  const [type, setType] = useState<AccountType>(account?.type ?? 'cash')
  const [isDefault, setIsDefault] = useState(account?.is_default ?? false)
  const [amount, setAmount] = useState(
    account?.opening_balance === null || account?.opening_balance === undefined
      ? ''
      : String(account.opening_balance.amount_minor / 100),
  )
  const [failure, setFailure] = useState<ApiError | null>(null)

  // Generated once per sheet, not per render: a retried POST carrying a fresh id is a second
  // account, and the server has no way to tell (UI CLAUDE.md rule 4).
  const newId = useMemo(() => uuidv7(), [])

  const locked = account === null ? null : lockReason(account)
  const trimmed = name.trim()
  const amountMinor = amount.trim() === '' ? null : parseToMinor(amount)
  // `parseToMinor('0')` returns 0, which is falsy — compare with `=== null` or a zero amount
  // silently becomes "no amount" (UI CLAUDE.md rule 3).
  const amountIsValid = amount.trim() === '' || amountMinor !== null
  const canSave = trimmed !== '' && amountIsValid

  const save = useMutation({
    mutationFn: () => {
      // Only sent when it can still change. Sending it on a locked account would be a
      // guaranteed 409 for a field the user was not offered.
      const opening = locked === null && amountMinor !== null ? amountMinor : undefined

      if (account === null) {
        return createAccount({
          id: newId,
          name: trimmed,
          type,
          is_default: isDefault,
          opening_balance_minor: opening,
        })
      }
      return updateAccount(account.id, {
        name: trimmed === account.name ? undefined : trimmed,
        type: type === account.type ? undefined : type,
        is_default: isDefault === account.is_default ? undefined : isDefault,
        opening_balance_minor: opening,
      })
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.accountsAll })
      onDone({
        title: `${saved.name} ${isEdit ? 'updated' : 'added'}`,
        sub:
          saved.opening_balance === null
            ? 'No opening amount recorded.'
            : `Opening amount ${formatMinor(saved.opening_balance.amount_minor)}.`,
      })
    },
    onError: (error) => {
      if (error instanceof ApiError) setFailure(error)
    },
  })

  const setArchived = useMutation({
    mutationFn: (archived: boolean) =>
      archived ? archiveAccount(account!.id) : restoreAccount(account!.id),
    onSuccess: (_result, archived) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.accountsAll })
      onDone({
        title: `${account!.name} ${archived ? 'archived' : 'restored'}`,
        sub: archived
          ? 'Hidden from the entry screen. Every transaction is kept.'
          : 'Back on the entry screen.',
      })
    },
    onError: (error) => {
      if (error instanceof ApiError) setFailure(error)
    },
  })

  const busy = save.isPending || setArchived.isPending

  return (
    <BottomSheet
      title={isEdit ? 'Edit account' : 'New account'}
      subtitle={isEdit ? undefined : 'A label for where money went out from.'}
      onClose={onClose}
    >
      <label className="block">
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Name
        </span>
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          // Generic, not a bank name: the type buttons below already carry "Bank" and "Credit
          // card", which is the useful hint. A brand here would be a guess about the user.
          placeholder="Savings"
          maxLength={80}
          className="mt-1.5 w-full rounded-[10px] px-3 py-2.5 text-[13.5px]"
          style={{
            background: 'var(--surface-soft)',
            border: '0.5px solid rgb(255 255 255 / 0.14)',
            color: 'var(--text)',
          }}
        />
      </label>

      <fieldset className="mt-4">
        <legend className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Type
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {ACCOUNT_TYPES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={type === option}
              onClick={() => setType(option)}
              className="rounded-[9px] px-3 py-2 text-[12px]"
              style={
                type === option
                  ? { background: 'var(--color-brand)', color: 'var(--color-on-brand)' }
                  : {
                      border: '0.5px solid rgb(255 255 255 / 0.14)',
                      color: 'var(--text-dim)',
                    }
              }
            >
              {ACCOUNT_TYPE_LABEL[option]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-4">
        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Amount in this account
        </span>
        {locked === null ? (
          <>
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              placeholder="0"
              className="numeric mt-1.5 w-full rounded-[10px] px-3 py-2.5 text-[13.5px]"
              style={{
                background: 'var(--surface-soft)',
                border: '0.5px solid rgb(255 255 255 / 0.14)',
                color: 'var(--text)',
              }}
            />
            <p className="mt-1.5 text-[11px] leading-[1.45]" style={{ color: 'var(--text-muted)' }}>
              Recorded with today's date, as a one-off note of what this account holds. It is not
              a running balance — nothing is subtracted from it when you log a spend yet.
            </p>
          </>
        ) : (
          <p className="mt-1.5 text-[11px] leading-[1.45]" style={{ color: 'var(--text-muted)' }}>
            {account?.opening_balance === null
              ? 'Cannot be set now. '
              : `${formatMinor(account!.opening_balance!.amount_minor)}. `}
            {locked}
          </p>
        )}
      </div>

      <label className="mt-4 flex items-center gap-2.5">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(event) => setIsDefault(event.target.checked)}
        />
        <span className="text-[12.5px]" style={{ color: 'var(--text-dim)' }}>
          Use as the default on the entry screen
        </span>
      </label>

      {failure !== null && (
        <div
          className="mt-4 rounded-[10px] px-3 py-[11px]"
          style={{ border: '0.5px solid rgb(255 255 255 / 0.2)' }}
        >
          <div className="text-[10.5px]" style={{ letterSpacing: '0.06em', color: '#8E9099' }}>
            {failure.code.replace(/_/g, ' ').toUpperCase()}
          </div>
          <div className="mt-1 text-[12px] leading-[1.45]" style={{ color: 'var(--text)' }}>
            {accountMessageFor(failure.code, trimmed)}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-2">
        <button
          type="button"
          disabled={!canSave || busy}
          onClick={() => save.mutate()}
          className="flex-1 rounded-[10px] px-4 py-2.5 text-[13px] font-medium"
          style={{
            background: 'var(--color-brand)',
            color: 'var(--color-on-brand)',
            opacity: !canSave || busy ? 0.5 : 1,
          }}
        >
          {save.isPending ? 'Saving…' : isEdit ? 'Save' : 'Add account'}
        </button>

        {isEdit && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setArchived.mutate(!account.is_archived)}
            className="rounded-[10px] px-4 py-2.5 text-[13px]"
            style={{
              border: '0.5px solid rgb(255 255 255 / 0.14)',
              color: 'var(--text-dim)',
            }}
          >
            {account.is_archived ? 'Restore' : 'Archive'}
          </button>
        )}
      </div>

      {isEdit && !account.is_archived && (
        <p className="mt-2.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          Archiving hides it from the entry screen and keeps every transaction. Accounts are never
          deleted, because the history of where money went out from outlives the account.
        </p>
      )}
    </BottomSheet>
  )
}
