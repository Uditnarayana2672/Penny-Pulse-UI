/** Wire types. Bodies are snake_case in both directions — there is no
 *  case-transformation layer, on purpose: one spelling per field, everywhere. */

export type Direction = 'in' | 'out' | 'transfer'
export type TransferRole = 'from' | 'to'
export type EntryMethod = 'keypad' | 'quick_add' | 'import'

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
