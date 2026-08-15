/** The entry keypad's arithmetic, evaluated entirely here.
 *
 *  The API receives a single resolved integer and never an expression: sending arithmetic to
 *  the server would mean the server parsing untrusted input, and the client would not be able
 *  to show a running total. The expression itself is never persisted.
 *
 *  Addition and subtraction only. A keypad that can multiply invites a keypad that needs
 *  brackets, and splitting a bill is a Phase 3 feature with its own screen.
 */

import { parseToMinor } from '@/lib/money'

export type KeypadKey =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | '.' | '00' | '+' | '-' | '=' | 'back'

const OPERATORS = new Set(['+', '-'])

/** The expression with `key` applied. Invalid presses are ignored rather than rejected. */
export function pressKey(expression: string, key: KeypadKey): string {
  if (key === 'back') return expression.slice(0, -1)
  if (key === '=') return collapse(expression)

  if (OPERATORS.has(key)) {
    // Nothing to operate on yet, and never two operators in a row — the second replaces the
    // first, which is what a user pressing "+" then "−" means.
    if (expression === '') return expression
    if (OPERATORS.has(expression.slice(-1))) return expression.slice(0, -1) + key
    return expression + key
  }

  const currentTerm = lastTerm(expression)

  if (key === '.') {
    // One decimal point per term, and paise are two digits at most.
    if (currentTerm.includes('.')) return expression
    return expression + (currentTerm === '' ? '0.' : '.')
  }

  const digits = key === '00' ? '00' : key
  if (fractionDigits(currentTerm) + digits.length > 2) return expression
  // A leading zero is replaced rather than accumulated: "0" then "5" is 5, not 05.
  if (currentTerm === '0' && key !== '00') return expression.slice(0, -1) + digits
  return expression + digits
}

/** The resolved amount in paise, or null when the expression is not a usable amount yet.
 *
 *  Null covers empty, a trailing operator, an unparseable term, a total of zero, and a
 *  negative total. All five are "not an amount", and `amount_minor` must be positive — the
 *  sign of a transaction lives in `direction`, never in the number.
 */
export function evaluateToMinor(expression: string): number | null {
  const terms = splitTerms(expression)
  if (terms === null) return null

  let total = 0
  for (const { sign, value } of terms) {
    const minor = parseToMinor(value)
    if (minor === null) return null
    total += sign * minor
  }

  return total > 0 ? total : null
}

/** The expression spaced for display: `250+30` reads as `250 + 30`. */
export function formatExpression(expression: string): string {
  if (expression === '') return '0'
  return expression.replace(/([+-])/g, ' $1 ').trim()
}

/** Whether the expression still has arithmetic left in it, so `=` is worth offering. */
export function hasPendingOperator(expression: string): boolean {
  return /[+-]/.test(expression)
}

/** `=` resolves the expression to a single term, leaving it editable. */
function collapse(expression: string): string {
  const minor = evaluateToMinor(expression)
  if (minor === null) return expression
  // Back to a plain decimal string so further digits append to it normally.
  return minor % 100 === 0 ? String(minor / 100) : (minor / 100).toFixed(2)
}

function lastTerm(expression: string): string {
  const parts = expression.split(/[+-]/)
  return parts[parts.length - 1] ?? ''
}

function fractionDigits(term: string): number {
  const dot = term.indexOf('.')
  return dot === -1 ? 0 : term.length - dot - 1
}

interface Term {
  sign: 1 | -1
  value: string
}

/** Terms with their signs, or null if the expression cannot be split cleanly. */
function splitTerms(expression: string): Term[] | null {
  if (expression === '') return null
  if (OPERATORS.has(expression.slice(-1))) return null

  const terms: Term[] = []
  let sign: 1 | -1 = 1
  let current = ''

  for (const character of expression) {
    if (OPERATORS.has(character)) {
      if (current === '') return null
      terms.push({ sign, value: current })
      sign = character === '-' ? -1 : 1
      current = ''
      continue
    }
    current += character
  }

  if (current === '') return null
  terms.push({ sign, value: current })
  return terms
}
