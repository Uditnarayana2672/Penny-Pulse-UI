import { getAccessToken } from '@/lib/supabase'
import type { ApiErrorResponse } from '@/types/api'

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

/** Carries the server's stable `code`. Branch on `code`, never on `message` — the
 *  message is for logs and the client owns its own wording. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly field?: string
  /** Structured facts about a conflict, present only where the code implies them. Narrow
   *  it at the call site — see `details` on `ApiErrorBody`. */
  readonly details?: unknown

  constructor(
    status: number,
    code: string,
    message: string,
    field?: string,
    details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.field = field
    this.details = details
  }

  get isUnauthenticated(): boolean {
    return this.status === 401
  }

  get needsOnboarding(): boolean {
    return this.code === 'onboarding_required'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options
  const token = await getAccessToken()

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    signal,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) {
    return undefined as T
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const envelope = payload as ApiErrorResponse | null
    throw new ApiError(
      response.status,
      envelope?.error?.code ?? 'network_error',
      envelope?.error?.message ?? response.statusText,
      envelope?.error?.field,
      envelope?.error?.details,
    )
  }

  return payload as T
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  /** POST bodies carry a client-generated `id`. Re-POSTing the same id returns 200
   *  with the existing row, which is what makes an optimistic save safe to retry. */
  post: <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
