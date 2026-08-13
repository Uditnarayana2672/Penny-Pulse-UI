/** Display formatting only.
 *
 *  Which local day a transaction belongs to is decided by the backend in the user's
 *  timezone and arrives as `occurred_on_local`. The client formats it; it never
 *  recomputes it, because a phone with the wrong timezone would silently move a spend
 *  into the wrong budget period.
 */

const DAY = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const DAY_WITH_WEEKDAY = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const TIME = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' })

/** `occurred_on_local` is a plain "YYYY-MM-DD" — parsing it as a Date would apply an
 *  offset it does not have. */
function fromLocalDateString(localDate: string): Date {
  const [year, month, day] = localDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDay(localDate: string): string {
  return DAY.format(fromLocalDateString(localDate))
}

export function formatDayWithWeekday(localDate: string): string {
  return DAY_WITH_WEEKDAY.format(fromLocalDateString(localDate))
}

export function formatTime(occurredAt: string): string {
  return TIME.format(new Date(occurredAt))
}

export function todayLocalDate(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
