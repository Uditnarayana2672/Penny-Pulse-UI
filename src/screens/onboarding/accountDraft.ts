import { uuidv7 } from '@/lib/ids'
import type { AccountType } from '@/types/api'

/** An account being drafted during onboarding.
 *
 *  Its `id` is generated when the row appears and never regenerated, so a submit that fails
 *  and is retried carries the same id and the server treats it as a replay.
 *
 *  In its own module rather than beside the component, for the same reason `authContext.ts`
 *  is split from `AuthProvider.tsx`: a file that exports both a component and a function
 *  breaks Fast Refresh and trips `react/only-export-components`.
 */
export interface DraftAccount {
  id: string
  name: string
  type: AccountType
  is_default: boolean
}

/** The default every user starts with (delta D3: skippable, defaults to Cash). */
export function newCashAccount(): DraftAccount {
  return { id: uuidv7(), name: 'Cash', type: 'cash', is_default: true }
}

export function newEmptyAccount(isFirst: boolean): DraftAccount {
  return { id: uuidv7(), name: '', type: 'bank', is_default: isFirst }
}
