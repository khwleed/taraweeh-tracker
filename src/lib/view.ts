// Derived, display-ready data for a masjid's Ramadan.
import { nightDate } from './dates'
import { TOTAL_AYAHS, pagesIn, pagesThrough } from './quran'
import { MAX_NIGHTS, resolve, type Night, type ResolvedNight } from './schedule'
import type { MasjidInfo, NightRow } from './types'

export type NightView = ResolvedNight & {
  date: string
  rakaat: number
  imamName: string | null
  note: string | null
  noteAuthor: string | null
  /** Planned range before any actual was recorded for this night (for planned vs actual display). */
  plannedPages: number
  state: 'done' | 'tonight' | 'upcoming' | 'cancelled' | 'missed-update' | 'none'
}

export function toNights(rows: NightRow[]): Night[] {
  const byN = new Map(rows.map((r) => [r.n, r]))
  return Array.from({ length: MAX_NIGHTS }, (_, i) => {
    const r = byN.get(i + 1)
    return { n: i + 1, plannedEnd: r?.plannedEnd ?? null, actualEnd: r?.actualEnd ?? null, cancelled: r?.cancelled ?? false }
  })
}

export function buildNights(masjid: MasjidInfo, rows: NightRow[], todayNight: number): NightView[] {
  const nights = toNights(rows)
  const byN = new Map(rows.map((r) => [r.n, r]))
  const resolved = resolve(nights, masjid.startAyah)
  return resolved.map((x) => {
    const r = byN.get(x.n)
    const plannedPages = x.plannedEnd !== null && x.plannedEnd >= x.start ? pagesIn(x.start, x.plannedEnd) : 0
    let state: NightView['state']
    if (x.cancelled) state = 'cancelled'
    else if (x.end === null) state = 'none'
    else if (x.actualEnd !== null) state = 'done'
    else if (x.n === todayNight) state = 'tonight'
    else if (x.n < todayNight) state = 'missed-update' // past, but not recorded: assume plan was followed
    else state = 'upcoming'
    return {
      ...x,
      date: nightDate(masjid.firstNightDate, x.n),
      rakaat: r?.rakaat ?? masjid.rakaat,
      imamName: r?.imamName ?? null,
      note: r?.note ?? null,
      noteAuthor: r?.noteAuthor ?? null,
      plannedPages,
      state,
    }
  })
}

/** Share of the Quran recited up to and including `uptoNight` (treating unrecorded past nights as per plan). */
export function progressThrough(nights: NightView[], uptoNight: number): number {
  let last = 0
  for (const x of nights) if (x.n <= uptoNight && x.end !== null) last = x.end
  return pagesThrough(last) / pagesThrough(TOTAL_AYAHS)
}

export function khatmNight(nights: NightView[]): number | null {
  return nights.find((x) => x.end === TOTAL_AYAHS)?.n ?? null
}

/** Pages the person has heard, from the nights they marked attended. */
export function personalProgress(nights: NightView[], attended: number[]) {
  const set = new Set(attended)
  let pages = 0
  for (const x of nights) if (set.has(x.n) && x.end !== null) pages += x.pages
  return pages / pagesThrough(TOTAL_AYAHS)
}

/** Longest run of consecutive attended nights ending at the latest attended night, and the current streak. */
export function streak(attended: number[], todayNight: number) {
  const set = new Set(attended)
  let best = 0
  let run = 0
  for (let n = 1; n <= MAX_NIGHTS; n++) {
    run = set.has(n) ? run + 1 : 0
    best = Math.max(best, run)
  }
  let current = 0
  // A streak is still alive today if yesterday was attended, even if tonight hasn't happened yet.
  let n = set.has(todayNight) ? todayNight : todayNight - 1
  while (n >= 1 && set.has(n)) {
    current++
    n--
  }
  return { best, current }
}

/** Share of the Quran the masjid has recited so far: nights before tonight, plus tonight once it's recorded. */
export function recitedSoFar(nights: NightView[], todayNight: number): number {
  if (todayNight < 1) return 0
  const tonight = nights[Math.min(30, todayNight) - 1]
  const upto = Math.min(30, todayNight - 1 + (tonight && (tonight.actualEnd !== null || tonight.cancelled) ? 1 : 0))
  return progressThrough(nights, upto)
}
