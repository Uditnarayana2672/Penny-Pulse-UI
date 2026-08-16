import { api } from '@/lib/apiClient'
import type {
  Account,
  AccountArchiveOut,
  AccountCreateIn,
  AccountList,
  AccountPatchIn,
} from '@/types/api'

/** Accounts, each with the opening amount the user recorded and the date they recorded it.
 *
 *  There is no balance endpoint and no total, by design (D3): the server sends observations,
 *  and deriving a current figure from them is Phase 2 work that the anchor and estimate
 *  machinery makes honest. Do not add the subtraction here. */
export function getAccounts(
  includeArchived: boolean,
  signal?: AbortSignal,
): Promise<AccountList> {
  return api.get<AccountList>(
    `/accounts?include_archived=${String(includeArchived)}`,
    signal,
  )
}

/** 201 on create, 200 on replay of the same client-generated id. */
export function createAccount(body: AccountCreateIn): Promise<Account> {
  return api.post<Account>('/accounts', body)
}

/** Rename, retype, promote to default, or set the opening amount while it is still unlocked.
 *
 *  A `409 opening_balance_locked` means the account already has transactions and the figure is
 *  fixed — catch it and render inline rather than letting it reach a generic error path. */
export function updateAccount(accountId: string, body: AccountPatchIn): Promise<Account> {
  return api.patch<Account>(`/accounts/${accountId}`, body)
}

export function archiveAccount(accountId: string): Promise<AccountArchiveOut> {
  return api.post<AccountArchiveOut>(`/accounts/${accountId}/archive`, {})
}

export function restoreAccount(accountId: string): Promise<AccountArchiveOut> {
  return api.post<AccountArchiveOut>(`/accounts/${accountId}/restore`, {})
}
