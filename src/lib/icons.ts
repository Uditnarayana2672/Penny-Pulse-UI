/** Seeded icon tokens to Tabler class names — the **cold-cache fallback only**.
 *
 *  Since `0011` the real mapping is served by `GET /icon-catalog`, which sends a
 *  `render_value` per token so a new icon is seed data rather than an app release. This
 *  table survives for the one frame before that response arrives, and for `iconClass('dots')`
 *  inside `CategoryIcon` when a pack uses a renderer this build predates.
 *
 *  `category_template.icon` holds generic tokens (`utensils`, `cart`, `film`) rather than
 *  icon-set class names, so the API is not married to one icon library. Several of them are
 *  not Tabler names at all — `ti-utensils`, `ti-cart`, `ti-film` and `ti-undo` do not exist,
 *  and an unmapped token renders as an empty box rather than a missing-icon glyph, which is
 *  why this table exists instead of interpolating the token directly.
 *
 *  Every value below is checked against @tabler/icons-webfont@3.7.0, the version
 *  `index.html` loads. That check is the point of the file and is not optional: an empty box
 *  is invisible in review and obvious only on a phone.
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
  // NOT `laptop`. `ti-laptop` does not exist in the webfont, so the seeded Freelance income
  // category drew an empty box. The prototype had `ti-device-laptop` right and this table
  // had it wrong; `0011` seeds the corrected class and carries the same note.
  laptop: 'device-laptop',
  undo: 'arrow-back-up',
  question: 'question-mark',
}

/** A Tabler webfont class for a seeded icon token, falling back to a neutral glyph. */
export function iconClass(icon: string): string {
  return `ti ti-${TABLER_NAME[icon] ?? 'dots'}`
}
