import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { mergeCategory } from '@/api/categories'
import { ApiError } from '@/lib/apiClient'
import { queryKeys } from '@/lib/queryClient'
import { BottomSheet } from '@/screens/categories/BottomSheet'
import { CategoryIcon } from '@/screens/categories/CategoryIcon'
import {
  errorCodeLabel,
  messageFor,
  rendererFor,
} from '@/screens/categories/categoryPresentation'
import type { ToastMessage } from '@/screens/categories/Toast'
import type { CategoryItem, IconCatalogOut } from '@/types/api'

interface MergeSheetProps {
  source: CategoryItem
  /** Same kind, not archived, not the source. Chosen by the caller, which holds the list. */
  candidates: CategoryItem[]
  catalog: IconCatalogOut | undefined
  onClose: () => void
  onDone: (toast: ToastMessage) => void
}

/** Move every transaction from one category into another, then archive the source.
 *
 *  The subtitle counts from `source.total_transaction_count` and the confirmation counts from
 *  the response's `transactions_moved`, and those are allowed to differ — the server moves
 *  non-deleted rows only, and it is the authority on how many that was. The client states
 *  what happened, never what it predicted.
 *
 *  `archive_source` is left at the API's default of `true` and stated in the copy rather than
 *  offered as a switch. `false` leaves a live, empty, same-kind category sitting next to the
 *  one it just fed, which is a near-duplicate the user was arguably merging to avoid.
 *
 *  No second confirmation, matching the prototype. Merge is reversible in the only sense that
 *  matters — the transactions still exist and the source is archived, not deleted — so a
 *  confirm dialog would be ceremony.
 */
export function MergeSheet({
  source,
  candidates,
  catalog,
  onClose,
  onDone,
}: MergeSheetProps) {
  const queryClient = useQueryClient()
  const [targetId, setTargetId] = useState<string | null>(null)

  const merge = useMutation({
    mutationFn: (target: string) => mergeCategory(source.id, target),
    onSuccess: async (result) => {
      const target = candidates.find((item) => item.id === result.target_category_id)
      // Invalidate before handing back: the toast says the list changed, so the list must
      // already be refetching when it appears.
      await queryClient.invalidateQueries({ queryKey: queryKeys.categoriesAll })
      onDone({
        title: `${result.transactions_moved} transactions moved`,
        sub: `${source.name} → ${target?.name ?? 'the target category'}`,
      })
    },
  })

  const failure = merge.error instanceof ApiError ? merge.error : null

  return (
    <BottomSheet
      title={`Merge ${source.name} into…`}
      subtitle={`${source.total_transaction_count} transactions will move · ${source.name} is then archived`}
      onClose={onClose}
    >
      {candidates.length === 0 ? (
        <p className="pb-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          There is no other active {source.kind} category to merge into. Create one first, or
          archive this category instead.
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {candidates.map((candidate) => {
            const isSelected = candidate.id === targetId
            return (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setTargetId(candidate.id)}
                className="flex items-center gap-2.5 rounded-[11px] px-3 py-[11px] text-left text-[13px]"
                style={{
                  background: isSelected ? 'rgb(255 255 255 / 0.07)' : 'transparent',
                  border: `0.5px solid ${isSelected ? 'var(--color-brand)' : 'rgb(255 255 255 / 0.09)'}`,
                  color: 'var(--text)',
                }}
              >
                <CategoryIcon
                  renderValue={candidate.resolved_render_value}
                  renderer={rendererFor(catalog, candidate.icon_pack_key)}
                  size={16}
                />
                <span className="truncate">{candidate.name}</span>
              </button>
            )
          })}
        </div>
      )}

      {failure !== null && (
        <div
          role="alert"
          className="rounded-[10px] px-3 py-[11px]"
          style={{ border: '0.5px solid rgb(255 255 255 / 0.2)' }}
        >
          <div
            className="text-[10.5px]"
            style={{ letterSpacing: '0.06em', color: '#8E9099' }}
          >
            {errorCodeLabel(failure.code)}
          </div>
          <div className="mt-1 text-[12px] leading-[1.45]">
            {messageFor(failure.code, source.name, source.kind)}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={targetId === null || merge.isPending}
        onClick={() => {
          if (targetId !== null) merge.mutate(targetId)
        }}
        className="rounded-[10px] py-[13px] text-center text-[14px] font-medium"
        style={
          targetId === null || merge.isPending
            ? {
                background: 'rgb(255 255 255 / 0.05)',
                color: 'var(--text-muted)',
                border: '0.5px solid rgb(255 255 255 / 0.09)',
              }
            : {
                background: 'var(--color-brand)',
                color: 'var(--color-on-brand)',
                border: '0.5px solid rgb(255 255 255 / 0.09)',
              }
        }
      >
        {merge.isPending ? 'Merging…' : 'Merge'}
      </button>
    </BottomSheet>
  )
}
