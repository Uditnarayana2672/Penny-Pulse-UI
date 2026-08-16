import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { createCategory, getCategorySuggestions } from '@/api/categories'
import { ApiError } from '@/lib/apiClient'
import { uuidv7 } from '@/lib/ids'
import { queryKeys } from '@/lib/queryClient'
import { CategoryIcon } from '@/screens/categories/CategoryIcon'
import {
  errorCodeLabel,
  messageFor,
  rendererFor,
  suggestionMetaLine,
} from '@/screens/categories/categoryPresentation'
import type { ToastMessage } from '@/screens/categories/Toast'
import type { CategorySuggestion, IconCatalogOut, Kind } from '@/types/api'

interface SuggestedSectionProps {
  kind: Kind
  catalog: IconCatalogOut | undefined
  onAdded: (message: ToastMessage) => void
}

/** Presets this user has no category for, each one tap from existing.
 *
 *  Onboarding offers the starter templates once, as an opt-out list, so a preset unticked on
 *  day one had no route back short of retyping its name, icon, colour and bucket by hand. This
 *  is that route — and the only way to reach the wider set `0012` added, which onboarding
 *  deliberately never shows.
 *
 *  Adding one is an ordinary `POST /categories` carrying the preset's own values plus
 *  `template_key`. Not a bespoke endpoint: going through the same path means a tapped
 *  suggestion inherits the idempotency, the exact-duplicate block and the near-duplicate
 *  warning that a hand-typed category already gets, rather than a second write path where all
 *  three would have to be re-implemented and kept in step.
 *
 *  Nothing here is computed. The bucket, flexibility, colour and glyph all arrive from the
 *  server, which resolves the icon through the same resolver the category list uses — so a
 *  tile and the row it becomes cannot draw different icons.
 */
export function SuggestedSection({ kind, catalog, onAdded }: SuggestedSectionProps) {
  const queryClient = useQueryClient()
  // Which preset the failure belongs to, so the message sits under the row that caused it
  // rather than at the top of a section the user may have scrolled past.
  const [failure, setFailure] = useState<{ templateKey: string; error: ApiError } | null>(null)

  const suggestions = useQuery({
    queryKey: queryKeys.categorySuggestions(kind),
    queryFn: ({ signal }) => getCategorySuggestions(kind, signal),
  })

  const add = useMutation({
    mutationFn: (suggestion: CategorySuggestion) =>
      createCategory({
        // Generated at the moment of the tap and not reused: this is a fresh category, and
        // the mutation is not retried, so there is no replay for an id to key.
        id: uuidv7(),
        name: suggestion.name,
        short_label: suggestion.short_label,
        icon: suggestion.icon,
        colour: suggestion.colour,
        kind,
        default_bucket: suggestion.default_bucket,
        flexibility: suggestion.flexibility,
        template_key: suggestion.template_key,
      }),
    onSuccess: (created) => {
      setFailure(null)
      // `categoriesAll` is the shared prefix, so this refreshes the list, the entry grid and
      // this section's own query in one call — the tapped row leaves as the list gains it.
      void queryClient.invalidateQueries({ queryKey: queryKeys.categoriesAll })
      onAdded({
        title: `${created.name} added`,
        sub: 'No budget limit yet — set one from the Budget screen.',
      })
    },
    onError: (error, suggestion) => {
      if (error instanceof ApiError) {
        setFailure({ templateKey: suggestion.template_key, error })
      }
    },
  })

  const items = suggestions.data?.items ?? []

  // Hidden rather than empty, and hidden on failure too. The section is additive — every
  // category it offers is reachable through New — so an error strip here would raise an alarm
  // about something optional, directly under a list that loaded fine.
  if (items.length === 0) return null

  return (
    <section className="pt-5">
      <h2
        className="px-[3px] pb-2 text-[10.5px] uppercase"
        style={{ letterSpacing: '0.06em', color: 'var(--text-muted)' }}
      >
        Suggested
      </h2>

      <div
        className="overflow-hidden rounded-[14px]"
        style={{
          background: 'var(--surface-soft)',
          border: '0.5px solid rgb(255 255 255 / 0.09)',
        }}
      >
        {items.map((suggestion, index) => {
          const isAdding = add.isPending && add.variables?.template_key === suggestion.template_key
          const rowFailure =
            failure !== null && failure.templateKey === suggestion.template_key
              ? failure.error
              : null

          return (
            <div
              key={suggestion.template_key}
              style={{
                borderTop: index === 0 ? 'none' : '0.5px solid rgb(255 255 255 / 0.06)',
              }}
            >
              <button
                type="button"
                aria-label={`Add ${suggestion.name}`}
                // Every write on this page waits for the server, and this one can be refused
                // by a near-duplicate. A row that vanished optimistically and came back would
                // be a worse answer than one that takes 200ms.
                disabled={add.isPending}
                onClick={() => add.mutate(suggestion)}
                className="flex w-full items-center gap-[11px] px-[13px] py-3 text-left"
                style={{ opacity: isAdding ? 0.5 : 1 }}
              >
                <span
                  className="flex flex-none items-center justify-center rounded-[10px]"
                  style={{ width: 34, height: 34, background: 'var(--surface-raised)' }}
                >
                  <CategoryIcon
                    renderValue={suggestion.resolved_render_value}
                    renderer={rendererFor(catalog, suggestion.icon_pack_key)}
                    size={17}
                  />
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[13.5px] font-medium"
                    style={{ color: 'var(--text)' }}
                  >
                    {suggestion.name}
                  </span>
                  <span
                    className="mt-0.5 block text-[10.5px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {suggestionMetaLine(suggestion, kind)}
                  </span>
                </span>

                <i
                  aria-hidden="true"
                  className={`ti flex-none text-[16px] ${isAdding ? 'ti-dots' : 'ti-plus'}`}
                  style={{ color: 'var(--text-dim)' }}
                />
              </button>

              {/* Inline and persistent, matching the sheet: a near-duplicate is a choice, and
                  a strip that vanishes after 2.8 seconds cannot hold one. */}
              {rowFailure !== null && (
                <div className="px-[13px] pb-3">
                  <div
                    className="rounded-[10px] px-3 py-[11px]"
                    style={{ border: '0.5px solid rgb(255 255 255 / 0.2)' }}
                  >
                    <div
                      className="text-[10.5px]"
                      style={{ letterSpacing: '0.06em', color: '#8E9099' }}
                    >
                      {errorCodeLabel(rowFailure.code)}
                    </div>
                    <div className="mt-1 text-[12px] leading-[1.45]" style={{ color: 'var(--text)' }}>
                      {messageFor(rowFailure.code, suggestion.name, kind)}
                    </div>
                    <div className="mt-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Use New to add it under a different name.
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
