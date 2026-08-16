/** Presentation helpers for the Accounts screen. No React, no rules.
 *
 *  Kept out of the component files because `react/only-export-components` means a file that
 *  exports a component may export nothing else — the same split `categoryPresentation.ts` uses.
 */

import { formatMinor } from '@/lib/money'
import type { Account, AccountType, OpeningBalance } from '@/types/api'

/** The middle dot the prototype uses everywhere, U+00B7, always space-padded. */
const SEPARATOR = ' · '

/** The types the sheet offers, in the order it shows them.
 *
 *  All six the database accepts. `investment` and `loan` are unglamorous in Phase 1 — nothing
 *  computes interest or maturity yet — but the column already constrains the set, and offering
 *  five of six would make the sixth unreachable without an app release for no reason.
 */
export const ACCOUNT_TYPES: AccountType[] = [
  'cash',
  'bank',
  'wallet',
  'credit_card',
  'loan',
  'investment',
]

/** `credit_card` as `Credit card`. The wire value is snake_case; the label is ours. */
export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  cash: 'Cash',
  bank: 'Bank',
  wallet: 'Wallet',
  credit_card: 'Credit card',
  loan: 'Loan',
  investment: 'Investment',
}

/** A default glyph per type, used until per-account icons are worth a picker.
 *
 *  These are Tabler classes verified against the webfont the app pins, the same discipline
 *  `tests/fixtures/tabler_icons_3.7.0.txt` enforces for category icons: an unknown class draws
 *  an empty box, which review cannot see and only a phone reveals.
 */
export const ACCOUNT_TYPE_ICON: Record<AccountType, string> = {
  cash: 'ti ti-cash',
  bank: 'ti ti-building-bank',
  wallet: 'ti ti-wallet',
  credit_card: 'ti ti-credit-card',
  loan: 'ti ti-receipt',
  investment: 'ti ti-chart-line',
}

/** `Bank · default`, plus `archived` where it applies. */
export function accountMetaLine(account: Account): string {
  const parts: string[] = [ACCOUNT_TYPE_LABEL[account.type]]
  if (account.is_default) parts.push('default')
  if (account.is_liability) parts.push('liability')
  if (account.is_archived) parts.push('archived')
  return parts.join(SEPARATOR)
}

/** `₹12,400 as of 17 Aug`, or `Not set`.
 *
 *  **The date is not decoration.** A bare figure reads as a live balance, which is the one
 *  claim this screen must not make (D3): nothing subtracts spending from it and nothing
 *  refreshes it, so presenting it as "your balance" would be wrong within a day. Naming the day
 *  it was observed makes it what it actually is — a note the user wrote.
 */
export function openingLine(opening: OpeningBalance | null): string {
  if (opening === null) return 'Not set'
  return `${formatMinor(opening.amount_minor)} as of ${shortDate(opening.observed_on_local)}`
}

/** `17 Aug` — day and short month, matching the prototype's own date style.
 *
 *  Parsed as a local date, not a UTC instant: `observed_on_local` is already a calendar day the
 *  server computed in the profile's timezone, and `new Date('2026-08-17')` would be midnight UTC
 *  and could render as the 16th for a user behind it.
 */
export function shortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, day),
  )
}

/** Why the opening amount cannot be edited, in words, or null when it can.
 *
 *  Shown instead of a disabled input with no explanation: the reason is specific and the user
 *  can act on it — the figure is fixed because spending has been measured against it.
 */
export function lockReason(account: Account): string | null {
  if (account.transaction_count === 0) return null
  const plural = account.transaction_count === 1 ? 'transaction' : 'transactions'
  return `Fixed — ${account.transaction_count} ${plural} already recorded against this account.`
}

/** Copy per error code. Branching on `code`, never `message` (UI CLAUDE.md rule 5). */
export function accountMessageFor(code: string, name: string): string {
  switch (code) {
    case 'duplicate_account_name':
      return `An account called “${name}” already exists.`
    case 'opening_balance_locked':
      return 'This account already has transactions, so its opening amount is fixed.'
    case 'account_not_found':
      return 'That account no longer exists. Pull to refresh.'
    case 'validation_failed':
      return 'Check the name and amount — the server did not accept them.'
    default:
      return 'Could not save that. Try again.'
  }
}
