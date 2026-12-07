// Date helpers. Dates are plain ISO "YYYY-MM-DD" strings, interpreted as calendar dates (no time of day).

const DAY = 86400_000

const toUtc = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** Today's date in a timezone, as YYYY-MM-DD. */
export function todayIn(timezone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
  } catch {
    return now.toISOString().slice(0, 10)
  }
}

/** The evening date on which Taraweeh night `n` is prayed. */
export function nightDate(firstNightDate: string, n: number): string {
  return new Date(toUtc(firstNightDate) + (n - 1) * DAY).toISOString().slice(0, 10)
}

/** Which night's Taraweeh falls on `date` (1 = first night). */
export function nightOn(firstNightDate: string, date: string): number {
  return Math.round((toUtc(date) - toUtc(firstNightDate)) / DAY) + 1
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(toUtc(iso)).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' })
}
