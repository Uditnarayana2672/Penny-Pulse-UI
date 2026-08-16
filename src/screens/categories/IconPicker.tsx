import { useState } from 'react'

import { CategoryIcon } from '@/screens/categories/CategoryIcon'
import {
  iconsForKind,
  matchesIconSearch,
  normaliseIconToken,
  packsWithIcons,
} from '@/screens/categories/categoryPresentation'
import type { IconCatalogOut, Kind } from '@/types/api'

interface IconPickerProps {
  catalog: IconCatalogOut | undefined
  /** Which set to offer. Income and expense are deliberately different sets. */
  kind: Kind
  /** The stored token, e.g. `tabler:utensils`. */
  selected: string
  onSelect: (token: string) => void
}

/** The icon grid, filtered to the kind and grouped by pack.
 *
 *  Everything here comes from `GET /icon-catalog`: the tokens, the glyphs, the labels, the
 *  keywords, the grouping and which kind each icon belongs to. That is the whole payoff of
 *  `0011` — **a new pack is seed rows and this file does not change**, because `CategoryIcon`
 *  already switches on the pack's `renderer`.
 *
 *  Icons are filtered by `kind_hint`, not merely sorted by it. The prototype offered all
 *  eighteen on both tabs; with the catalog now seeding around forty, showing a user creating
 *  "Rent received" the Groceries basket is noise they have to read past every time.
 *
 *  Search matches keywords as well as labels, which is what makes the seed's Indian
 *  vocabulary reachable: `kirana` finds Groceries, `petrol` finds Fuel, `fd` finds Interest.
 */
export function IconPicker({ catalog, kind, selected, onSelect }: IconPickerProps) {
  const [query, setQuery] = useState('')

  const offered = iconsForKind(catalog, kind).filter((icon) =>
    matchesIconSearch(icon, query),
  )
  const packs = packsWithIcons(catalog, offered)
  // A category written before 0011's backfill holds `dots`, not `tabler:dots`, and the
  // comparison below is what tells the user which icon they already have.
  const selectedToken = normaliseIconToken(selected)

  return (
    <div>
      <div className="mb-[7px] flex items-baseline justify-between">
        <span
          className="text-[10.5px] uppercase"
          style={{ letterSpacing: '0.06em', color: 'var(--text-muted)' }}
        >
          Icon
        </span>
        <span className="text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
          {kind === 'income' ? 'income set' : 'expense set'}
        </span>
      </div>

      <label htmlFor="icon-search" className="sr-only">
        Search icons
      </label>
      <input
        id="icon-search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search — food, petrol, salary, fd"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="mb-2.5 w-full rounded-[10px] px-3 py-2 text-[12.5px] outline-none"
        style={{
          boxSizing: 'border-box',
          background: 'var(--surface-soft)',
          border: '0.5px solid rgb(255 255 255 / 0.12)',
          color: 'var(--text)',
        }}
      />

      {catalog === undefined ? (
        <p className="py-3 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          Loading icons…
        </p>
      ) : packs.length === 0 ? (
        <p className="py-3 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          No icon matches “{query.trim()}”.
        </p>
      ) : (
        packs.map((pack) => (
          <div key={pack.packKey} className="mb-2.5 last:mb-0">
            {/* The label only earns its space once there are two packs to tell apart. */}
            {packs.length > 1 && (
              <div
                className="mb-1.5 text-[10px] uppercase"
                style={{ letterSpacing: '0.06em', color: 'var(--text-muted)' }}
              >
                {pack.label}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {pack.icons.map((icon) => {
                const isSelected = icon.token === selectedToken
                return (
                  <button
                    key={icon.token}
                    type="button"
                    // The label, not the token: "Fuel" is what a screen reader should say,
                    // and `aria-pressed` is what tells it which one is chosen.
                    aria-label={icon.label}
                    aria-pressed={isSelected}
                    title={icon.label}
                    onClick={() => onSelect(icon.token)}
                    className="flex items-center justify-center rounded-[11px]"
                    style={{
                      width: 40,
                      height: 40,
                      background: isSelected ? 'var(--color-brand)' : 'var(--surface-soft)',
                      border: '0.5px solid rgb(255 255 255 / 0.09)',
                    }}
                  >
                    <CategoryIcon
                      renderValue={icon.render_value}
                      renderer={pack.renderer}
                      size={18}
                      colour={isSelected ? 'var(--color-on-brand)' : '#8E9099'}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        ))
      )}
    </div>
  )
}
