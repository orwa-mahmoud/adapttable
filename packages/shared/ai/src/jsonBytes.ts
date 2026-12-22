/**
 * The size of a value as the JSON a transport sends, in UTF-8 bytes. Exact,
 * because a transport limit is about bytes; a value JSON cannot express
 * counts as empty.
 */
export function jsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value) ?? "").byteLength;
}
