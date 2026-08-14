/** Seeded icon tokens to Tabler class names.
 *
 *  `category_template.icon` holds generic tokens (`utensils`, `cart`, `film`) rather than
 *  icon-set class names, so the API is not married to one icon library. Several of them are
 *  not Tabler names at all — `ti-utensils`, `ti-cart`, `ti-film` and `ti-undo` do not exist,
 *  and an unmapped token renders as an empty box rather than a missing-icon glyph, which is
 *  why this table exists instead of interpolating the token directly.
 */
const TABLER_NAME: Record<string, string> = {
  utensils: 'tools-kitchen-2',
  basket: 'basket',
  bus: 'bus',
  home: 'home',
  bolt: 'bolt',
  heart: 'heart',
  sparkles: 'sparkles',
  cart: 'shopping-cart',
  film: 'movie',
  book: 'book',
  receipt: 'receipt',
  dots: 'dots',
  wallet: 'wallet',
  laptop: 'laptop',
  undo: 'arrow-back-up',
  question: 'question-mark',
}

/** A Tabler webfont class for a seeded icon token, falling back to a neutral glyph. */
export function iconClass(icon: string): string {
  return `ti ti-${TABLER_NAME[icon] ?? 'dots'}`
}
