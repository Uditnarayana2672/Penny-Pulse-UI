/** Presentation helpers for the Categories page. No React, no rules.
 *
 *  Kept out of the component files because `react/only-export-components` means a file that
 *  exports a component may export nothing else — the same split `authContext.ts` and
 *  `accountDraft.ts` already use.
 */

import { formatMinor } from '@/lib/money'
import type {
  Bucket,
  CategoryItem,
  CategorySuggestion,
  IconAssetOut,
  IconCatalogOut,
  Kind,
} from '@/types/api'

/** The buckets a user may choose, in the order the sheet shows them.
 *
 *  All five, including `EXCLUDED`: it is the only way to keep a category out of every rollup
 *  without archiving it, and the server has a real answer for the one case it goes wrong —
 *  `category_has_budget_limits` when a live limit exists. Hiding the option would leave that
 *  guard, and the copy for it, permanently unreachable.
 */
export const BUCKETS: Bucket[] = ['NEEDS', 'WANTS', 'FUTURE', 'DEBT', 'EXCLUDED']

/** The middle dot the prototype uses everywhere, U+00B7, always space-padded. */
const SEPARATOR = ' · '

/** Left-border colours for the bucket.
 *
 *  **The bucket is a thin left border, never the row's fill** (spec decision 1493): if the
 *  bucket drove the fill, the entry grid would become two colours and users would start
 *  reading labels instead of recognising shapes.
 *
 *  The prototype defines no bucket palette at all — it is strictly monochrome — so these
 *  are taken from the seeded `colour_swatch` set rather than invented, which keeps a chart,
 *  a category chip and this border agreeing about what each colour means.
 */
export const BUCKET_BORDER: Record<Bucket, string> = {
  NEEDS: '#0588F0',
  WANTS: '#F76B15',
  FUTURE: '#30A46C',
  DEBT: '#E5484D',
  EXCLUDED: '#6E7076',
}

/** How a pack's assets are drawn. Unknown renderers fall back rather than throwing.
 *
 *  This is the whole reason a new emoji pack costs nothing here: `unicode` is already
 *  handled, so a pack that uses it arrives as data and renders. Only a genuinely new
 *  *renderer* would need code, and that is a different event from a new pack. */
export function rendererFor(
  catalog: IconCatalogOut | undefined,
  packKey: string,
): string {
  return catalog?.packs.find((pack) => pack.pack_key === packKey)?.renderer ?? 'glyph_font'
}

/** `NEEDS · flex 4`, or `Income`, with `· system` appended where it applies.
 *
 *  Income rows read the literal word `Income` in place of a bucket — they have neither a
 *  bucket nor a flexibility, and an empty meta line would look like a rendering bug. */
export function metaLine(category: CategoryItem): string {
  const parts: string[] = []
  if (category.kind === 'income') {
    parts.push('Income')
  } else {
    if (category.default_bucket !== null) parts.push(category.default_bucket)
    if (category.flexibility !== null) parts.push(`flex ${category.flexibility}`)
  }
  if (category.is_system) parts.push('system')
  return parts.join(SEPARATOR)
}

/** `NEEDS · flex 3` for a preset that is not a category yet.
 *
 *  Separate from `metaLine` rather than a widened signature: a suggestion has no `is_system`,
 *  no stats and no pin, so the shared version would be three optional-field checks to serve
 *  two callers. Income presets read `Income` for the same reason rows do — an empty line
 *  looks like a rendering fault.
 */
export function suggestionMetaLine(suggestion: CategorySuggestion, kind: Kind): string {
  if (kind === 'income') return 'Income'
  const parts: string[] = []
  if (suggestion.default_bucket !== null) parts.push(suggestion.default_bucket)
  if (suggestion.flexibility !== null) parts.push(`flex ${suggestion.flexibility}`)
  return parts.join(SEPARATOR)
}

/** `1 txns · ₹9,300 · last 11 Aug`, or `Never used`.
 *
 *  Every figure comes from the response. `last_txn_at` is formatted, never derived — the
 *  client owns no rules, including "when was this last used". */
export function statsLine(category: CategoryItem): string {
  if (category.stats === null) {
    return category.total_transaction_count === 0
      ? 'Never used'
      : `${category.total_transaction_count} txns`
  }

  const { transaction_count, spent_minor, last_txn_at } = category.stats
  if (transaction_count === 0 && category.total_transaction_count === 0) return 'Never used'

  const parts = [`${transaction_count} txns`, formatMinor(spent_minor)]
  if (last_txn_at !== null) parts.push(`last ${shortDate(last_txn_at)}`)
  return parts.join(SEPARATOR)
}

/** `11 Aug` — day and short month, matching the prototype's `dayLabel(...).slice(4)`. */
export function shortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(
    new Date(iso),
  )
}

/** `{n} active · {m} archived · sprawl is what kills a category set`.
 *
 *  The tail is not decoration and is kept verbatim: it is the page telling the user what
 *  the screen is for. Counts come from the list length, never a hardcoded number — the
 *  seed is a user-chosen subset of the templates and changes without an app release. */
export function subtitleLine(activeCount: number, archivedCount: number): string {
  return `${activeCount} active${SEPARATOR}${archivedCount} archived${SEPARATOR}sprawl is what kills a category set`
}

/** The icons offered for one kind, ordered as the catalog sent them.
 *
 *  **Income and expense get different icons** — the picker filters on `kind_hint` rather than
 *  showing one 45-tile grid twice. Earning and spending share no vocabulary: nothing is
 *  categorised as both a bus ticket and a salary, and a user creating an income source should
 *  not scan past Groceries to find Interest.
 *
 *  Assets hinted `null` are offered on both, and exactly two are — Other and Unaccounted.
 *  That is the server's call, made in `0011`'s seed, not a list held here: a later seed can
 *  re-hint an asset and this function needs no edit.
 */
export function iconsForKind(
  catalog: IconCatalogOut | undefined,
  kind: Kind,
): IconAssetOut[] {
  if (catalog === undefined) return []
  return catalog.icons.filter(
    (icon) => icon.kind_hint === kind || icon.kind_hint === null,
  )
}

/** A stored token in the catalog's namespaced form — `dots` becomes `tabler:dots`.
 *
 *  Needed because the API returns `category.icon` exactly as stored, and rows written before
 *  `0011`'s backfill hold the bare form. Comparing a bare token against the catalog's
 *  namespaced ones matched nothing, so opening such a category showed no icon selected and
 *  the user could not tell which one it already had.
 *
 *  This mirrors the server's `normalise_token`, deliberately: the server documents both forms
 *  as valid on the way in and its resolver is tolerant of each, so the picker has to be too.
 *  It is a token-format convention, not a rule about money or periods — the client is not
 *  deciding anything here, only reading the same two spellings of one name.
 */
export function normaliseIconToken(token: string): string {
  const trimmed = token.trim()
  return trimmed.includes(':') ? trimmed : `tabler:${trimmed}`
}

/** Narrows a picker to what the user typed, against the label, the keywords and the token.
 *
 *  Keywords are why this is worth having: the seed puts `petrol`, `diesel` and `pump` on the
 *  Fuel icon, so the word an Indian user reaches for finds the glyph a designer named Fuel.
 */
export function matchesIconSearch(icon: IconAssetOut, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle === '') return true
  if (icon.label.toLowerCase().includes(needle)) return true
  if (icon.token.toLowerCase().includes(needle)) return true
  return icon.keywords.some((keyword) => keyword.includes(needle))
}

/** Packs that have at least one icon in `icons`, in the catalog's own order.
 *
 *  Ordering comes from `pack.sort_order` rather than the icon list so a pack keeps its place
 *  when a search empties and refills it. A pack with no matches is dropped entirely, which is
 *  what stops a header sitting above nothing.
 */
export function packsWithIcons(
  catalog: IconCatalogOut | undefined,
  icons: IconAssetOut[],
): IconPackWithIcons[] {
  if (catalog === undefined) return []
  const grouped: IconPackWithIcons[] = []
  for (const pack of catalog.packs) {
    const members = icons.filter((icon) => icon.pack_key === pack.pack_key)
    if (members.length > 0) {
      grouped.push({ packKey: pack.pack_key, label: pack.label, renderer: pack.renderer, icons: members })
    }
  }
  return grouped
}

export interface IconPackWithIcons {
  packKey: string
  label: string
  renderer: string
  icons: IconAssetOut[]
}

/** `duplicate_category_name` as `DUPLICATE CATEGORY NAME`.
 *
 *  The prototype's error card shows the machine code above the sentence, and it is worth
 *  keeping: it is the one string a user can quote back that identifies the rule exactly. Our
 *  codes are lowercase (the server's convention) so the shouting is presentational.
 */
export function errorCodeLabel(code: string): string {
  return code.replace(/_/g, ' ').toUpperCase()
}

/** Whether `force: true` can get past this error.
 *
 *  Only a near-duplicate. An exact clash is never overridable — `category_unique_name` would
 *  reject the insert anyway — so offering "Add anyway" on one would be a button that cannot
 *  work. */
export function isOverridable(code: string): boolean {
  return code === 'near_duplicate_category'
}

/** Copy per error code. No generic "Something went wrong" anywhere on this page.
 *
 *  Branching on `code`, never `message` — the server's wording is for logs and the client
 *  owns what a user reads. Ported verbatim from the prototype where it defined a string. */
export function messageFor(code: string, name: string, kind: string): string {
  switch (code) {
    case 'duplicate_category_name':
      return `A ${kind} category called “${name}” already exists. This one cannot be overridden.`
    case 'near_duplicate_category':
      return `Very close to an existing category. Merging into it usually beats a second one.`
    case 'pin_limit_reached':
      return 'Four pinned categories per kind is the limit. Unpin one first.'
    case 'system_category_immutable':
      return 'This is a system category and cannot be changed.'
    case 'category_has_budget_limits':
      return 'This category holds a budget limit, so it cannot become excluded.'
    case 'unknown_icon_token':
      return 'That icon is no longer available. Pick another.'
    case 'kind_mismatch':
      return 'Categories can only merge into the same kind.'
    case 'merge_into_self':
      return 'Pick a different category to merge into.'
    case 'version_conflict':
      return 'This category changed on another device. Reopen it and try again.'
    case 'validation_failed':
      return 'Check the name — the server did not accept it.'
    default:
      return 'Could not save that. Try again.'
  }
}
