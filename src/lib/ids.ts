/** Client-generated primary keys.
 *
 *  Every id in this API comes from the client and is the idempotency key for a retried
 *  write, so there is no local-id to server-id mapping layer anywhere.
 */

/**
 * A UUIDv7: 48 bits of big-endian Unix milliseconds, then randomness.
 *
 * Hand-rolled because `crypto.randomUUID()` produces v4, and these values are the primary
 * keys of `id UUID PRIMARY KEY` tables. A time-ordered key keeps inserts at the right-hand
 * edge of the btree instead of scattering them across it, which is the whole reason the API
 * specifies v7. Twelve lines is cheaper than a dependency.
 */
export function uuidv7(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)

  const millis = Date.now()
  // Bitwise operators coerce to int32, which truncates — the floor is intentional.
  bytes[0] = (millis / 2 ** 40) & 0xff
  bytes[1] = (millis / 2 ** 32) & 0xff
  bytes[2] = (millis / 2 ** 24) & 0xff
  bytes[3] = (millis / 2 ** 16) & 0xff
  bytes[4] = (millis / 2 ** 8) & 0xff
  bytes[5] = millis & 0xff

  bytes[6] = (bytes[6] & 0x0f) | 0x70 // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // RFC 4122 variant

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}
