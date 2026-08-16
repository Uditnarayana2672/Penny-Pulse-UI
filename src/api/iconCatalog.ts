import { api } from '@/lib/apiClient'
import type { IconCatalogOut } from '@/types/api'

/** The pickable icon and colour set, served rather than hardcoded.
 *
 *  This is what replaces the token-to-glyph map the client used to ship: every asset
 *  arrives with a `render_value` and a `renderer`, so adding an emoji pack is seed data in
 *  a migration and no change here or in any component.
 *
 *  Not sending `app_build` hides any pack gated behind `min_app_build`. That is the safe
 *  direction — a pack this client cannot draw is worse than one it never sees — and there
 *  is no build number to send until the PWA starts stamping one. */
export function getIconCatalog(signal?: AbortSignal): Promise<IconCatalogOut> {
  return api.get<IconCatalogOut>('/icon-catalog', signal)
}
