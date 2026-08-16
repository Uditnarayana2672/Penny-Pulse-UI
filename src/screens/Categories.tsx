import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'

import { getCategories } from '@/api/categories'
import { getIconCatalog } from '@/api/iconCatalog'
import { ScreenError, ScreenLoading } from '@/components/ScreenState'
import { queryKeys } from '@/lib/queryClient'
import { CategoryRow } from '@/screens/categories/CategoryRow'
import { CategorySheet } from '@/screens/categories/CategorySheet'
import { MergeSheet } from '@/screens/categories/MergeSheet'
import { SuggestedSection } from '@/screens/categories/SuggestedSection'
import { Toast } from '@/screens/categories/Toast'
import type { ToastMessage } from '@/screens/categories/Toast'
import { rendererFor, subtitleLine } from '@/screens/categories/categoryPresentation'
import type { CategoryItem, Kind } from '@/types/api'

/** Which sheet is open, if any.
 *
 *  A string-literal union rather than three booleans, per house style — and it holds a
 *  category *id* rather than a category, so a sheet that stays open across an invalidation
 *  reads the refetched row instead of the copy it was handed on mount. */
type SheetState =
  | { step: 'closed' }
  | { step: 'create' }
  | { step: 'edit'; categoryId: string }
  | { step: 'merge'; categoryId: string }

/** The Categories list, and every write that starts from it.
 *
 *  Every number on this screen comes from the API. The subtitle's counts are the length of
 *  what arrived, never a hardcoded twelve — the seeded set is a user-chosen subset of the
 *  templates and can change without an app release.
 *
 *  Archived rows are fetched alongside active ones (`include_archived`) so the counts in the
 *  subtitle are true without a second request, and rendered inline at 45% opacity.
 *
 *  Writes wait for the server. There is no optimistic update here even for a pin, because
 *  every write on this page can be *refused* for a reason the user has to read — a pin by the
 *  four-per-kind cap, a rename by a duplicate, a delete by its history — and a row that
 *  flips and then flips back is a worse answer than one that takes 200ms.
 */
export function Categories() {
  const navigate = useNavigate()
  const [kind, setKind] = useState<Kind>('expense')
  const [sheet, setSheet] = useState<SheetState>({ step: 'closed' })
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const categories = useQuery({
    queryKey: queryKeys.categoryList(kind, true),
    queryFn: ({ signal }) =>
      getCategories({ kind, sort: 'name', withStats: true, includeArchived: true }, signal),
  })

  // Separate query, separate cache entry: the catalog is the same for every tab and every
  // user, and the server revalidates it by ETag rather than re-sending it.
  const catalog = useQuery({
    queryKey: queryKeys.iconCatalog,
    queryFn: ({ signal }) => getIconCatalog(signal),
    // It changes only when a migration seeds a pack, so re-asking on every mount is waste.
    staleTime: 60 * 60 * 1000,
  })

  if (categories.isPending) return <ScreenLoading label="Loading categories" />

  if (categories.isError) {
    return (
      <ScreenError
        title="Could not load categories"
        detail="Check your connection and try again."
        onRetry={() => void categories.refetch()}
      />
    )
  }

  const items = categories.data?.items ?? []
  const active = items.filter((item) => !item.is_archived)
  const archived = items.filter((item) => item.is_archived)

  const openSheet = (category: CategoryItem) =>
    setSheet({ step: 'edit', categoryId: category.id })

  const closeSheet = () => setSheet({ step: 'closed' })

  const finish = (message: ToastMessage) => {
    setToast(message)
    closeSheet()
  }

  const sheetCategory =
    sheet.step === 'edit' || sheet.step === 'merge'
      ? (items.find((item) => item.id === sheet.categoryId) ?? null)
      : null

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between px-4 pt-2.5 pb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Back"
            onClick={() => void navigate(-1)}
            className="flex h-11 w-11 items-center justify-center -ml-3"
          >
            <i className="ti ti-arrow-left text-[18px]" style={{ color: 'var(--text-dim)' }} />
          </button>
          <h1
            className="text-base font-semibold"
            style={{ letterSpacing: '-0.01em', color: 'var(--text)' }}
          >
            Categories
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSheet({ step: 'create' })}
            className="flex items-center gap-1.5 rounded-[9px] px-[11px] py-[7px] text-xs"
            style={{
              border: '0.5px solid rgb(255 255 255 / 0.14)',
              color: 'var(--text)',
            }}
          >
            <i aria-hidden="true" className="ti ti-plus text-[14px]" />
            New
          </button>
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex items-center justify-center rounded-[10px]"
            style={{
              width: 32,
              height: 32,
              border: '0.5px solid rgb(255 255 255 / 0.09)',
            }}
          >
            <i className="ti ti-bell text-[16px]" style={{ color: 'var(--text-dim)' }} />
          </button>
        </div>
      </header>

      {/* A real tablist: the tabs swap what the list means, so a screen reader has to be
          told they are tabs and which one is selected. */}
      <div
        role="tablist"
        aria-label="Category kind"
        className="mx-4 flex gap-0.5 rounded-[11px] p-[3px]"
        style={{
          background: 'var(--surface-soft)',
          border: '0.5px solid rgb(255 255 255 / 0.09)',
        }}
      >
        {(['expense', 'income'] as const).map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={kind === tab}
            onClick={() => setKind(tab)}
            className="flex-1 rounded-[9px] py-2 text-center text-[12.5px] capitalize"
            style={
              kind === tab
                ? { background: 'var(--surface-raised)', color: 'var(--text)' }
                : { background: 'transparent', color: 'var(--text-muted)' }
            }
          >
            {tab}
          </button>
        ))}
      </div>

      <p className="px-4 pt-[9px] pb-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {subtitleLine(active.length, archived.length)}
      </p>

      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-5">
        {items.length === 0 ? (
          <div
            className="rounded-2xl px-4 py-8 text-center"
            style={{ background: 'var(--surface-soft)' }}
          >
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No {kind} categories yet.
            </p>
            <button
              type="button"
              onClick={() => setSheet({ step: 'create' })}
              className="mt-3.5 rounded-[10px] px-4 py-2.5 text-[13px] font-medium"
              style={{ background: 'var(--color-brand)', color: 'var(--color-on-brand)' }}
            >
              Create the first one
            </button>
          </div>
        ) : (
          <div
            className="overflow-hidden rounded-[14px]"
            style={{
              background: 'var(--surface-soft)',
              border: '0.5px solid rgb(255 255 255 / 0.09)',
            }}
          >
            {items.map((category, index) => (
              <CategoryRow
                key={category.id}
                category={category}
                renderer={rendererFor(catalog.data, category.icon_pack_key)}
                isFirst={index === 0}
                onOpen={openSheet}
              />
            ))}
          </div>
        )}

        {/* Below the list, not above it: what the user already has is the point of the screen,
            and presets they have not chosen are an offer. Keyed by tab so switching kinds
            refetches rather than showing the other tab's offers for a frame. */}
        <SuggestedSection key={kind} kind={kind} catalog={catalog.data} onAdded={setToast} />
      </div>

      {/* Keyed per row so the form state is initialised from the category once, on mount,
          with no effect to keep the two in step. */}
      {(sheet.step === 'create' || (sheet.step === 'edit' && sheetCategory !== null)) && (
        <CategorySheet
          key={sheet.step === 'edit' ? sheet.categoryId : 'create'}
          category={sheet.step === 'edit' ? sheetCategory : null}
          kind={kind}
          catalog={catalog.data}
          onClose={closeSheet}
          onDone={finish}
          onMerge={(category) => setSheet({ step: 'merge', categoryId: category.id })}
          onUseExisting={(categoryId) => setSheet({ step: 'edit', categoryId })}
        />
      )}

      {sheet.step === 'merge' && sheetCategory !== null && (
        <MergeSheet
          source={sheetCategory}
          // Same kind, still active, and not itself — the three the server would refuse with
          // `kind_mismatch` and `merge_into_self`. Offering them and reporting the 409 would
          // be a worse version of not offering them.
          candidates={items.filter(
            (item) =>
              item.id !== sheetCategory.id &&
              item.kind === sheetCategory.kind &&
              !item.is_archived,
          )}
          catalog={catalog.data}
          onClose={() => setSheet({ step: 'edit', categoryId: sheetCategory.id })}
          onDone={finish}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
