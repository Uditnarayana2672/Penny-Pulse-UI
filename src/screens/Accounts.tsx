import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'

import { getAccounts } from '@/api/accounts'
import { ScreenError, ScreenLoading } from '@/components/ScreenState'
import { queryKeys } from '@/lib/queryClient'
import { AccountSheet } from '@/screens/accounts/AccountSheet'
import {
  ACCOUNT_TYPE_ICON,
  accountMetaLine,
  openingLine,
} from '@/screens/accounts/accountPresentation'
import { Toast } from '@/screens/categories/Toast'
import type { ToastMessage } from '@/screens/categories/Toast'
import type { Account } from '@/types/api'

/** Which sheet is open, if any. A string-literal union, per house style, holding an *id* so a
 *  sheet left open across an invalidation reads the refetched row. */
type SheetState = { step: 'closed' } | { step: 'create' } | { step: 'edit'; accountId: string }

/** Accounts: where money goes out from, and what the user says each one holds.
 *
 *  **There is no balance on this screen and no total** (delta D3). Each row shows the amount the
 *  user recorded and the date they recorded it — "₹12,400 as of 17 Aug" — and nothing subtracts
 *  spending from it, nothing adds the accounts together, and nothing refreshes. That is the whole
 *  discipline of the screen: a figure with a date is a note the user wrote, while the same figure
 *  without one is a balance the app would then own the correctness of forever, and it drifts
 *  inside two weeks.
 *
 *  Deducting spend from these figures, and posting the difference to an Unaccounted category, is
 *  Phase 2. The `balance_anchor` table already carries `estimated_at_time_minor`, `gap_minor` and
 *  `adjustment_txn_id` for exactly that, which is why the amount here is stored as an anchor
 *  rather than a column — the later arithmetic has somewhere honest to land.
 *
 *  Archived accounts are listed inline at 45% opacity, as archived categories are: hiding them is
 *  what makes people forget they archived something.
 */
export function Accounts() {
  const navigate = useNavigate()
  const [sheet, setSheet] = useState<SheetState>({ step: 'closed' })
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const accounts = useQuery({
    queryKey: queryKeys.accounts(true),
    queryFn: ({ signal }) => getAccounts(true, signal),
  })

  if (accounts.isPending) return <ScreenLoading label="Loading accounts" />

  if (accounts.isError) {
    return (
      <ScreenError
        title="Could not load accounts"
        detail="Check your connection and try again."
        onRetry={() => void accounts.refetch()}
      />
    )
  }

  const items = accounts.data?.items ?? []
  const active = items.filter((item) => !item.is_archived)
  const sheetAccount =
    sheet.step === 'edit'
      ? (items.find((item) => item.id === sheet.accountId) ?? null)
      : null

  const openSheet = (account: Account) =>
    setSheet({ step: 'edit', accountId: account.id })

  const finish = (message: ToastMessage) => {
    setToast(message)
    setSheet({ step: 'closed' })
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-4 pt-2.5 pb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Back"
            onClick={() => void navigate(-1)}
            className="flex h-11 w-11 items-center justify-center -ml-3"
          >
            <i className="ti ti-arrow-left text-[18px]" style={{ color: 'var(--text-dim)' }} />
          </button>
          <h1
            className="text-base font-semibold"
            style={{ letterSpacing: '-0.01em', color: 'var(--text)' }}
          >
            Accounts
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setSheet({ step: 'create' })}
          className="flex items-center gap-1.5 rounded-[9px] px-[11px] py-[7px] text-xs"
          style={{ border: '0.5px solid rgb(255 255 255 / 0.14)', color: 'var(--text)' }}
        >
          <i aria-hidden="true" className="ti ti-plus text-[14px]" />
          New
        </button>
      </header>

      <p className="px-4 pt-1 pb-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {active.length} active · amounts are notes with a date, not running balances
      </p>

      <div className="flex-1 overflow-y-auto px-4 pt-2 pb-5">
        {items.length === 0 ? (
          <div
            className="rounded-2xl px-4 py-8 text-center"
            style={{ background: 'var(--surface-soft)' }}
          >
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No accounts yet.
            </p>
            <button
              type="button"
              onClick={() => setSheet({ step: 'create' })}
              className="mt-3.5 rounded-[10px] px-4 py-2.5 text-[13px] font-medium"
              style={{ background: 'var(--color-brand)', color: 'var(--color-on-brand)' }}
            >
              Add the first one
            </button>
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-[14px]"
            style={{
              background: 'var(--surface-soft)',
              border: '0.5px solid rgb(255 255 255 / 0.09)',
            }}
          >
            {items.map((account, index) => (
              <button
                key={account.id}
                type="button"
                onClick={() => openSheet(account)}
                className="flex w-full items-center gap-[11px] px-[13px] py-3 text-left"
                style={{
                  opacity: account.is_archived ? 0.45 : 1,
                  borderTop: index === 0 ? 'none' : '0.5px solid rgb(255 255 255 / 0.06)',
                }}
              >
                <span
                  className="flex flex-none items-center justify-center rounded-[10px]"
                  style={{ width: 34, height: 34, background: 'var(--surface-raised)' }}
                >
                  <i
                    aria-hidden="true"
                    className={`${ACCOUNT_TYPE_ICON[account.type]} text-[17px]`}
                    style={{ color: 'var(--text-dim)' }}
                  />
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[13.5px] font-medium"
                    style={{ color: 'var(--text)' }}
                  >
                    {account.name}
                  </span>
                  <span
                    className="mt-0.5 block text-[10.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {accountMetaLine(account)}
                  </span>
                </span>

                {/* Right-aligned like the category stats column, and never emphasised: it is a
                    recorded note, not a headline figure the screen is built around. */}
                <span
                  className="numeric flex-none text-right text-[10.5px]"
                  style={{ color: '#8E9099' }}
                >
                  {openingLine(account.opening_balance)}
                </span>
              </button>
            ))}
          </div>
        )}

        <p
          className="px-[3px] pt-4 text-[11px] leading-[1.5]"
          style={{ color: 'var(--text-muted)' }}
        >
          Spending is not deducted from these amounts yet. When it is, the difference between what
          you recorded and what the app expected will be posted to an Unaccounted category rather
          than silently changing the figure you entered.
        </p>
      </div>

      {(sheet.step === 'create' || (sheet.step === 'edit' && sheetAccount !== null)) && (
        <AccountSheet
          key={sheet.step === 'edit' ? sheet.accountId : 'create'}
          account={sheet.step === 'edit' ? sheetAccount : null}
          onClose={() => setSheet({ step: 'closed' })}
          onDone={finish}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
