import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import {
  archiveCategory,
  createCategory,
  deleteCategory,
  restoreCategory,
  updateCategory,
} from '@/api/categories'
import { ApiError } from '@/lib/apiClient'
import { uuidv7 } from '@/lib/ids'
import { queryKeys } from '@/lib/queryClient'
import { BottomSheet } from '@/screens/categories/BottomSheet'
import { IconPicker } from '@/screens/categories/IconPicker'
import {
  BUCKETS,
  errorCodeLabel,
  isOverridable,
  messageFor,
} from '@/screens/categories/categoryPresentation'
import type { ToastMessage } from '@/screens/categories/Toast'
import type {
  Bucket,
  CategoryItem,
  CategoryPatchIn,
  IconCatalogOut,
  Kind,
  NearDuplicateDetails,
} from '@/types/api'

interface CategorySheetProps {
  /** `null` creates. Anything else edits that row. */
  category: CategoryItem | null
  /** Which kind a new category will be. Ignored when editing — `kind` is immutable. */
  kind: Kind
  catalog: IconCatalogOut | undefined
  onClose: () => void
  onDone: (toast: ToastMessage) => void
  onMerge: (category: CategoryItem) => void
  /** "Use Food" on a near-duplicate: open the category the server matched instead. */
  onUseExisting: (categoryId: string) => void
}

/** Create or edit one category, and the home of archive, merge and delete.
 *
 *  One sheet for both, as the prototype has it: the fields are identical and a separate
 *  create screen would drift from the edit screen the first time a field was added.
 *
 *  Mounted with a `key` per category, so the field state below is initialised from props once
 *  and never synchronised in an effect. Re-opening a different row remounts rather than
 *  patching, which is why there is no `useEffect` here at all.
 *
 *  **`flexibility` can be left unset.** The server derives it from the bucket (NEEDS 2,
 *  WANTS 4, DEBT 1 …) and that mapping is a rule, so it lives there and nowhere else — the
 *  client owns no rules (rule 1). `Auto` sends no `flexibility` key and lets the server
 *  answer; the segments below are for a user who wants to disagree with it.
 */
export function CategorySheet({
  category,
  kind,
  catalog,
  onClose,
  onDone,
  onMerge,
  onUseExisting,
}: CategorySheetProps) {
  const queryClient = useQueryClient()
  const isEditing = category !== null
  const effectiveKind: Kind = category?.kind ?? kind

  // Generated once and reused across a `force` retry. A retry carrying a fresh id would be a
  // second row, not a replay, and the server has no way to tell the difference (rule 4).
  const [draftId] = useState(uuidv7)

  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState(category?.icon ?? 'tabler:dots')
  const [colour, setColour] = useState(
    category?.colour ?? catalog?.colours[0]?.hex ?? '#889096',
  )
  const [bucket, setBucket] = useState<Bucket>(category?.default_bucket ?? 'NEEDS')
  const [flexibility, setFlexibility] = useState<number | 'auto'>(
    category?.flexibility ?? 'auto',
  )
  const [isPinned, setIsPinned] = useState(category?.is_pinned ?? false)
  const [applyToPast, setApplyToPast] = useState(false)
  // A hard delete cannot be undone, so it takes two taps rather than a dialog.
  const [deleteArmed, setDeleteArmed] = useState(false)

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.categoriesAll })

  const create = useMutation({
    mutationFn: createCategory,
    onSuccess: async (saved) => {
      await invalidate()
      onDone({ title: 'Category created', sub: saved.name })
    },
  })

  const update = useMutation({
    mutationFn: (patch: CategoryPatchIn) => updateCategory(category?.id ?? '', patch),
    onSuccess: async (saved) => {
      await invalidate()
      onDone({
        title: 'Category updated',
        // The count comes from the response, never from what the client asked for: the
        // server rewrote non-deleted rows only and is the authority on how many that was.
        sub: saved.bucket_change.applied_to_past
          ? `${saved.name} · ${saved.bucket_change.past_transactions_updated} past transactions re-bucketed`
          : saved.name,
      })
    },
  })

  const setArchived = useMutation({
    mutationFn: (archive: boolean) =>
      archive ? archiveCategory(category?.id ?? '') : restoreCategory(category?.id ?? ''),
    onSuccess: async (saved) => {
      await invalidate()
      onDone({
        title: saved.is_archived ? 'Archived' : 'Restored',
        sub: `${saved.name} · history and past periods keep it`,
      })
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteCategory(category?.id ?? ''),
    onSuccess: async () => {
      await invalidate()
      onDone({ title: 'Category deleted', sub: 'It held no transactions' })
    },
  })

  const pending =
    create.isPending || update.isPending || setArchived.isPending || remove.isPending

  /** Any edit clears the last failure, exactly as the prototype does.
   *
   *  Without this a stale 409 sits under a form the user has already corrected, and the
   *  "Add anyway" button beside it would force a name they no longer typed. */
  const touch = () => {
    if (create.error !== null) create.reset()
    if (update.error !== null) update.reset()
    if (setArchived.error !== null) setArchived.reset()
    if (remove.error !== null) remove.reset()
    setDeleteArmed(false)
  }

  const failure =
    [create.error, update.error, setArchived.error, remove.error].find(
      (error): error is ApiError => error instanceof ApiError,
    ) ?? null

  const nearDuplicate =
    failure?.code === 'near_duplicate_category'
      ? (failure.details as NearDuplicateDetails | undefined)
      : undefined

  const trimmed = name.trim()
  const bucketChanged = isEditing && effectiveKind === 'expense' && bucket !== category.default_bucket

  const submit = (force: boolean) => {
    if (trimmed === '') return

    if (!isEditing) {
      create.mutate({
        id: draftId,
        name: trimmed,
        icon,
        colour,
        kind: effectiveKind,
        // Income takes neither, and the server rejects both on an income category.
        ...(effectiveKind === 'expense' ? { default_bucket: bucket } : {}),
        ...(effectiveKind === 'expense' && flexibility !== 'auto'
          ? { flexibility }
          : {}),
        ...(force ? { force: true } : {}),
      })
      return
    }

    // Only what changed. A PATCH that resends every field would rewrite `updated_at` and
    // arm `apply_to_past` on a bucket the user never touched.
    const patch: CategoryPatchIn = {}
    if (trimmed !== category.name) patch.name = trimmed
    if (icon !== category.icon) patch.icon = icon
    if (colour !== category.colour) patch.colour = colour
    if (isPinned !== category.is_pinned) patch.is_pinned = isPinned
    if (effectiveKind === 'expense') {
      if (bucket !== category.default_bucket) {
        patch.default_bucket = bucket
        if (applyToPast) patch.apply_to_past = true
      }
      if (flexibility !== 'auto' && flexibility !== category.flexibility) {
        patch.flexibility = flexibility
      }
    }

    if (Object.keys(patch).length === 0) {
      onClose()
      return
    }
    update.mutate(patch)
  }

  const label = (text: string) => (
    <div
      className="mb-[7px] text-[10.5px] uppercase"
      style={{ letterSpacing: '0.06em', color: 'var(--text-muted)' }}
    >
      {text}
    </div>
  )

  /** The prototype's pill: uppercase, tiny, and inverted when on. Its only toggle idiom —
   *  there is no switch anywhere in the design. */
  const chipStyle = (on: boolean) => ({
    background: on ? 'var(--color-brand)' : 'transparent',
    color: on ? 'var(--color-on-brand)' : '#8E9099',
    border: `0.5px solid ${on ? 'var(--color-brand)' : 'rgb(255 255 255 / 0.12)'}`,
    letterSpacing: '0.04em',
  })

  return (
    <BottomSheet
      title={isEditing ? 'Edit category' : `New ${effectiveKind} category`}
      onClose={onClose}
    >
      <div>
        {label('Name')}
        <label htmlFor="category-name" className="sr-only">
          Category name
        </label>
        <input
          id="category-name"
          value={name}
          onChange={(event) => {
            touch()
            setName(event.target.value)
          }}
          placeholder={effectiveKind === 'income' ? 'e.g. Rent received' : 'e.g. Outside food'}
          maxLength={60}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="w-full rounded-[10px] p-3 text-[15px] outline-none"
          style={{
            boxSizing: 'border-box',
            background: 'var(--surface-soft)',
            border: '0.5px solid rgb(255 255 255 / 0.12)',
            color: 'var(--text)',
          }}
        />
      </div>

      <IconPicker
        catalog={catalog}
        kind={effectiveKind}
        selected={icon}
        onSelect={(token) => {
          touch()
          setIcon(token)
        }}
      />

      <div>
        {label('Colour')}
        <div className="flex flex-wrap gap-1.5">
          {(catalog?.colours ?? []).map((swatch) => {
            const isSelected = swatch.hex === colour
            return (
              <button
                key={swatch.hex}
                type="button"
                aria-label={swatch.label}
                aria-pressed={isSelected}
                title={swatch.label}
                onClick={() => {
                  touch()
                  setColour(swatch.hex)
                }}
                className="flex items-center justify-center rounded-[11px]"
                style={{
                  width: 34,
                  height: 34,
                  background: swatch.hex,
                  // The fill *is* the value, so selection cannot be a fill change. A ring in
                  // the brand colour plus a tick is the only reading that survives a swatch
                  // whose hex happens to be near-white.
                  border: '0.5px solid rgb(255 255 255 / 0.14)',
                  boxShadow: isSelected ? '0 0 0 2px var(--color-brand)' : 'none',
                }}
              >
                {isSelected && (
                  <i
                    aria-hidden="true"
                    className="ti ti-check text-[15px]"
                    style={{ color: 'var(--color-on-brand)' }}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Income has neither a bucket nor a flexibility: buckets classify spending, and a
          salary is not a NEED. The server rejects both on an income category. */}
      {effectiveKind === 'expense' && (
        <div>
          {label('Default bucket')}
          <div className="flex flex-wrap gap-1.5">
            {BUCKETS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={bucket === option}
                onClick={() => {
                  touch()
                  setBucket(option)
                }}
                className="inline-flex items-center rounded-[8px] px-2 py-[5px] text-[10.5px] font-medium uppercase"
                style={chipStyle(bucket === option)}
              >
                {option}
              </button>
            ))}
          </div>

          <div className="mt-3">
            {label('Flexibility')}
            <div className="flex gap-[5px]">
              {(['auto', 1, 2, 3, 4, 5] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={flexibility === option}
                  onClick={() => {
                    touch()
                    setFlexibility(option)
                  }}
                  className="flex-1 rounded-[9px] py-[9px] text-center text-[12.5px]"
                  style={
                    flexibility === option
                      ? {
                          background: 'var(--color-brand)',
                          color: 'var(--color-on-brand)',
                          border: '0.5px solid rgb(255 255 255 / 0.09)',
                        }
                      : {
                          background: 'var(--surface-soft)',
                          color: '#8E9099',
                          border: '0.5px solid rgb(255 255 255 / 0.09)',
                        }
                  }
                >
                  {option === 'auto' ? 'Auto' : option}
                </button>
              ))}
            </div>
            {flexibility === 'auto' && (
              <p className="mt-1.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                Set from the bucket by the server — 1 is committed, 5 is easiest to cut.
              </p>
            )}
          </div>
        </div>
      )}

      {bucketChanged && (
        <div
          className="rounded-[11px] p-3"
          style={{ border: '0.5px solid rgb(255 255 255 / 0.14)' }}
        >
          <div className="text-[12.5px] font-medium">
            Apply the new bucket to past transactions?
          </div>
          <p className="mt-1 text-[11px] leading-[1.45]" style={{ color: 'var(--text-muted)' }}>
            Off by default — rewriting history would silently change every month you have
            already seen.
          </p>
          <button
            type="button"
            aria-pressed={applyToPast}
            onClick={() => setApplyToPast((current) => !current)}
            className="mt-2.5 inline-flex items-center rounded-[8px] px-2 py-[5px] text-[10.5px] font-medium uppercase"
            style={chipStyle(applyToPast)}
          >
            Rewrite past too
          </button>
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-pressed={isPinned}
          onClick={() => {
            touch()
            setIsPinned((current) => !current)
          }}
          className="inline-flex items-center rounded-[8px] px-2 py-[5px] text-[10.5px] font-medium uppercase"
          style={chipStyle(isPinned)}
        >
          Pinned in entry grid
        </button>
        <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          max 4
        </span>
      </div>

      {failure !== null && (
        <div
          role="alert"
          className="rounded-[10px] px-3 py-[11px]"
          style={{ border: '0.5px solid rgb(255 255 255 / 0.2)' }}
        >
          <div className="text-[10.5px]" style={{ letterSpacing: '0.06em', color: '#8E9099' }}>
            {errorCodeLabel(failure.code)}
          </div>
          <div className="mt-1 text-[12px] leading-[1.45]">
            {messageFor(failure.code, trimmed, effectiveKind)}
          </div>

          {/* Inline, never a toast: a near-duplicate is a choice the user has to make, and a
              strip that vanishes after 2.8 seconds cannot hold a choice. */}
          {nearDuplicate !== undefined && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {nearDuplicate.matches.map((match) => (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => onUseExisting(match.id)}
                  className="rounded-[9px] px-3 py-2 text-[12px] font-medium"
                  style={{
                    border: '0.5px solid rgb(255 255 255 / 0.14)',
                    color: 'var(--text-dim)',
                  }}
                >
                  Use {match.name}
                </button>
              ))}
              {isOverridable(failure.code) && nearDuplicate.overridable && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => submit(true)}
                  className="rounded-[9px] px-3 py-2 text-[12px] font-medium"
                  style={{
                    background: 'var(--color-brand)',
                    color: 'var(--color-on-brand)',
                  }}
                >
                  Add anyway
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        disabled={trimmed === '' || pending}
        onClick={() => submit(false)}
        className="rounded-[10px] py-[13px] text-center text-[14px] font-medium"
        style={
          trimmed === '' || pending
            ? { background: 'rgb(255 255 255 / 0.05)', color: 'var(--text-muted)' }
            : { background: 'var(--color-brand)', color: 'var(--color-on-brand)' }
        }
      >
        {pending ? 'Saving…' : 'Save category'}
      </button>

      {isEditing && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onMerge(category)}
            className="flex flex-1 items-center justify-center gap-[7px] rounded-[10px] p-3 text-[13px]"
            style={{
              border: '0.5px solid rgb(255 255 255 / 0.14)',
              color: 'var(--text-dim)',
            }}
          >
            <i aria-hidden="true" className="ti ti-arrow-merge text-[15px]" />
            Merge
          </button>

          <button
            type="button"
            disabled={pending}
            onClick={() => setArchived.mutate(!category.is_archived)}
            className="flex flex-1 items-center justify-center gap-[7px] rounded-[10px] p-3 text-[13px]"
            style={{
              border: '0.5px solid rgb(255 255 255 / 0.14)',
              color: 'var(--text-dim)',
            }}
          >
            <i aria-hidden="true" className="ti ti-archive text-[15px]" />
            {category.is_archived ? 'Restore' : 'Archive'}
          </button>

          <button
            type="button"
            disabled={pending}
            aria-label={deleteArmed ? 'Confirm delete' : 'Delete category'}
            onClick={() => {
              if (deleteArmed) remove.mutate()
              else setDeleteArmed(true)
            }}
            className="flex items-center justify-center rounded-[10px] text-[16px]"
            style={{
              width: deleteArmed ? undefined : 46,
              paddingLeft: deleteArmed ? 12 : undefined,
              paddingRight: deleteArmed ? 12 : undefined,
              fontSize: deleteArmed ? 13 : 16,
              border: '0.5px solid rgb(255 255 255 / 0.14)',
              color: deleteArmed ? 'var(--color-spend)' : 'var(--text-dim)',
            }}
          >
            {deleteArmed ? 'Delete?' : <i aria-hidden="true" className="ti ti-trash" />}
          </button>
        </div>
      )}
    </BottomSheet>
  )
}
