import { api } from '@/lib/apiClient'
import type { HealthOut } from '@/types/api'

/** One module per resource, mirroring the backend's routers. A screen imports from
 *  here and from nowhere else — no component calls `fetch` directly. */
export function getHealth(signal?: AbortSignal): Promise<HealthOut> {
  return api.get<HealthOut>('/health', signal)
}
