/** Paise in, rupees on screen. The app never holds a rupee float. */

const RUPEE_FORMAT = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const RUPEE_FORMAT_PAISE = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** `₹1,20,000`. Paise are hidden unless they are non-zero — nobody enters them. */
export function formatMinor(amountMinor: number): string {
  const rupees = amountMinor / 100
  return amountMinor % 100 === 0 ? RUPEE_FORMAT.format(rupees) : RUPEE_FORMAT_PAISE.format(rupees)
}

/** Keypad text ("1250", "1250.5") to paise. Returns null when it is not a number yet. */
export function parseToMinor(input: string): number | null {
  const trimmed = input.trim()
  if (trimmed === '' || !/^\d*(\.\d{0,2})?$/.test(trimmed)) return null

  const [whole, fraction = ''] = trimmed.split('.')
  const paise = Number(fraction.padEnd(2, '0'))
  return Number(whole || '0') * 100 + paise
}

/** Signed for display only. A transfer leg has no sign until `transfer_role` says
 *  which side left the account, so it shows as neither in nor out. */
export function displaySign(direction: string): -1 | 0 | 1 {
  if (direction === 'in') return 1
  if (direction === 'out') return -1
  return 0
}
