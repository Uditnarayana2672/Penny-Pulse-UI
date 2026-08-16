import { CategoryIcon } from '@/screens/categories/CategoryIcon'
import {
  BUCKET_BORDER,
  metaLine,
  statsLine,
} from '@/screens/categories/categoryPresentation'
import type { CategoryItem } from '@/types/api'

interface CategoryRowProps {
  category: CategoryItem
  renderer: string
  isFirst: boolean
  onOpen: (category: CategoryItem) => void
}

/** One category row: icon tile, name and pin, meta line, right-aligned stats.
 *
 *  The bucket shows as a **thin left border**, never as the row's fill (spec decision
 *  1493). Archived rows drop to 45% opacity and stay in the list rather than being
 *  sectioned off — the prototype keeps them inline, and hiding them is what makes people
 *  forget they archived something.
 *
 *  The whole row is one button so the 58px target is the tap target; 44px minimum comes
 *  free from the row's own height.
 */
export function CategoryRow({ category, renderer, isFirst, onOpen }: CategoryRowProps) {
  const bucketColour =
    category.default_bucket === null ? null : BUCKET_BORDER[category.default_bucket]

  return (
    <button
      type="button"
      onClick={() => onOpen(category)}
      className="flex w-full items-center gap-[11px] px-[13px] py-3 text-left"
      style={{
        opacity: category.is_archived ? 0.45 : 1,
        borderTop: isFirst ? 'none' : '0.5px solid rgb(255 255 255 / 0.06)',
        borderLeft: bucketColour === null ? '2px solid transparent' : `2px solid ${bucketColour}`,
      }}
    >
      <span
        className="flex flex-none items-center justify-center rounded-[10px]"
        style={{ width: 34, height: 34, background: 'var(--surface-raised)' }}
      >
        <CategoryIcon
          renderValue={category.resolved_render_value}
          renderer={renderer}
          size={17}
        />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] font-medium" style={{ color: 'var(--text)' }}>
            {category.name}
          </span>
          {category.is_pinned && (
            <i
              aria-label="Pinned"
              className="ti ti-pin text-[12px]"
              style={{ color: 'var(--text-muted)' }}
            />
          )}
        </span>
        <span
          className="mt-0.5 block text-[10.5px]"
          style={{ color: 'var(--text-muted)' }}
        >
          {metaLine(category)}
        </span>
      </span>

      <span
        className="numeric flex-none text-right text-[10.5px]"
        style={{ color: '#8E9099' }}
      >
        {statsLine(category)}
      </span>
    </button>
  )
}
