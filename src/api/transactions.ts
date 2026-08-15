import { api } from '@/lib/apiClient'
import type { TxnCreate, TxnCreateOut } from '@/types/api'

/** The single most important write in the system.
 *
 *  The response carries `budget_impact` and `habit` so the entry screen can show the new
 *  remaining figure and the streak without a second round trip. Replaying it with the same
 *  `id` returns 200 and the existing row, which is what makes a queued offline write safe. */
export function createTransaction(body: TxnCreate): Promise<TxnCreateOut> {
  return api.post<TxnCreateOut>('/transactions', body)
}
