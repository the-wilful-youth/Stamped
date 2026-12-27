/** RFC 4180: CRLF rows; fields with comma, quote or line break are quoted, quotes doubled. Objects become JSON; null is empty. */
export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return ''
  const cols = Object.keys(rows[0])
  const cell = (x: unknown) => {
    const s = x == null ? '' : typeof x === 'object' ? JSON.stringify(x) : String(x)
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  return [cols, ...rows.map((r) => cols.map((c) => r[c]))].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'
}
