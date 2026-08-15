import { api } from '@/lib/apiClient'
import type { CategoryListOut, CategorySort, Kind } from '@/types/api'

interface ListCategoriesOptions {
  kind: Kind
  sort?: CategorySort
  withStats?: boolean
  includeArchived?: boolean
}

/** The one endpoint that knows how to return a category.
 *
 *  The entry grid asks for `entry_order` — pinned first, then thirty-day usage, then name —
 *  and for no stats. The ordering is applied server-side regardless, so the client renders
 *  `items` in the order it receives and never re-sorts. */
export function getCategories(
  { kind, sort = 'name', withStats = false, includeArchived = false }: ListCategoriesOptions,
  signal?: AbortSignal,
): Promise<CategoryListOut> {
  const query = new URLSearchParams({
    kind,
    sort,
    with_stats: String(withStats),
    include_archived: String(includeArchived),
  })
  return api.get<CategoryListOut>(`/categories?${query.toString()}`, signal)
}
