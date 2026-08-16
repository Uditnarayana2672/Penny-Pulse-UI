import { iconClass } from '@/lib/icons'

interface CategoryIconProps {
  /** What to draw, exactly as the API resolved it. */
  renderValue: string
  /** How to draw it — `glyph_font`, `unicode` or `image_url`. */
  renderer: string
  /** Pixel size of the glyph. The row uses 17, the picker 18. */
  size?: number
  colour?: string
}

/** One component, switching on the pack's renderer.
 *
 *  This is what makes the icon catalog worth having. The old `iconClass()` map lived here
 *  in the client, so every new icon meant an app release; now the token, the glyph and the
 *  renderer all arrive from `GET /icon-catalog`, and a new emoji pack is seed rows in a
 *  migration with nothing to change in this file.
 *
 *  `iconClass('dots')` survives as the cold-cache fallback only: on a first load with no
 *  catalog yet, a row still has to draw something.
 *
 *  Always `aria-hidden` — the icon repeats the category name sitting next to it, and
 *  announcing "Food, picture of Food" is worse than silence.
 */
export function CategoryIcon({
  renderValue,
  renderer,
  size = 17,
  colour,
}: CategoryIconProps) {
  const style = { fontSize: `${size}px`, color: colour ?? 'var(--text-dim)' }

  if (renderer === 'unicode') {
    return (
      <span aria-hidden="true" style={{ ...style, lineHeight: 1 }}>
        {renderValue}
      </span>
    )
  }

  if (renderer === 'image_url') {
    return (
      <img
        aria-hidden="true"
        src={renderValue}
        alt=""
        width={size}
        height={size}
        style={{ display: 'block' }}
      />
    )
  }

  // `glyph_font`, and anything a future pack introduces that this build predates. A
  // renderer it cannot draw falls back to a neutral glyph rather than an empty box.
  const className = renderValue.startsWith('ti ') ? renderValue : iconClass('dots')
  return <i aria-hidden="true" className={className} style={style} />
}
