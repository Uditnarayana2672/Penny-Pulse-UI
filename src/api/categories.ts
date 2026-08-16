import { api } from '@/lib/apiClient'
import type {
  CategoryArchiveOut,
  CategoryCreateIn,
  CategoryItem,
  CategoryListOut,
  CategoryPatchIn,
  CategoryRestoreOut,
  CategorySort,
  CategorySuggestionList,
  CategoryUpdateOut,
  Kind,
  MergeOut,
} from '@/types/api'

interface ListCategoriesOptions {
  kind: Kind
  sort?: CategorySort
  withStats?: boolean
  includeArchived?: boolean
  budgetPeriodId?: string
}

/** The one endpoint that knows how to return a category.
 *
 *  The entry grid asks for `entry_order` — pinned first, then thirty-day usage, then name —
 *  and for no stats. The ordering is applied server-side regardless, so the client renders
 *  `items` in the order it receives and never re-sorts. */
export function getCategories(
  {
    kind,
    sort = 'name',
    withStats = false,
    includeArchived = false,
    budgetPeriodId,
  }: ListCategoriesOptions,
  signal?: AbortSignal,
): Promise<CategoryListOut> {
  const query = new URLSearchParams({
    kind,
    sort,
    with_stats: String(withStats),
    include_archived: String(includeArchived),
  })
  if (budgetPeriodId !== undefined) query.set('budget_period_id', budgetPeriodId)
  return api.get<CategoryListOut>(`/categories?${query.toString()}`, signal)
}

/** Presets this user has no category for, for one tab.
 *
 *  Shrinks as they are added, so an empty list is the normal end state and the section that
 *  renders it hides itself rather than showing an empty shell. */
export function getCategorySuggestions(
  kind: Kind,
  signal?: AbortSignal,
): Promise<CategorySuggestionList> {
  return api.get<CategorySuggestionList>(`/categories/suggestions?kind=${kind}`, signal)
}

/** 201 on create, 200 on replay of the same client-generated id.
 *
 *  A near-duplicate comes back as a 409 the caller is expected to catch and render inline —
 *  it is a choice, not a failure, so it must never reach a generic error path. */
export function createCategory(body: CategoryCreateIn): Promise<CategoryItem> {
  return api.post<CategoryItem>('/categories', body)
}

export function updateCategory(
  categoryId: string,
  body: CategoryPatchIn,
): Promise<CategoryUpdateOut> {
  return api.patch<CategoryUpdateOut>(`/categories/${categoryId}`, body)
}

export function archiveCategory(categoryId: string): Promise<CategoryArchiveOut> {
  return api.post<CategoryArchiveOut>(`/categories/${categoryId}/archive`, {})
}

export function restoreCategory(categoryId: string): Promise<CategoryRestoreOut> {
  return api.post<CategoryRestoreOut>(`/categories/${categoryId}/restore`, {})
}

/** `categoryId` is the SOURCE. The response reports exactly what moved, which is what the
 *  confirmation states — the client counts nothing itself. */
export function mergeCategory(
  categoryId: string,
  targetCategoryId: string,
  archiveSource = true,
): Promise<MergeOut> {
  return api.post<MergeOut>(`/categories/${categoryId}/merge`, {
    target_category_id: targetCategoryId,
    archive_source: archiveSource,
  })
}

/** 204 on success. Refused with 409 `category_not_empty` when any transaction ever used it,
 *  soft-deleted ones included, or when a closed period still holds a limit for it. */
export function deleteCategory(categoryId: string): Promise<void> {
  return api.delete<void>(`/categories/${categoryId}`)
}
